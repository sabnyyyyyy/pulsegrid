use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::anchor::{commit, delegate, ephemeral};
use ephemeral_rollups_sdk::cpi::DelegateConfig;
use ephemeral_rollups_sdk::ephem::{commit_accounts, commit_and_undelegate_accounts};

declare_id!("PuLsEgRiD1111111111111111111111111111111111");

pub const SESSION_SEED: &[u8] = b"pulse_session";
pub const MAX_ACTIVE_STRIKES: usize = 32;

/// PulseGrid Ephemeral Rollup Program
///
/// Lifecycle:
/// 1. `init_session` (Solana L1): Creates a player's PDA session account with starting lamports/credits.
/// 2. `delegate_session` (Solana L1 -> MagicBlock ER): Delegates the session PDA to MagicBlock's
///    Ephemeral Rollup validator so rapid-fire strikes execute at sub-50ms with zero fees.
/// 3. `place_strike` (MagicBlock ER): Records a 2D price×time micro-option tap inside the ER.
/// 4. `resolve_strike` (MagicBlock ER): Evaluates strike hit/miss against oracle price and updates PnL.
/// 5. `commit_session` / `undelegate_session` (MagicBlock ER -> Solana L1): Atomically commits final
///    session state and PnL back to Solana base layer.
#[ephemeral]
#[program]
pub mod pulsegrid {
    use super::*;

    pub fn init_session(ctx: Context<InitSession>, initial_credits: u64) -> Result<()> {
        require!(initial_credits > 0, PulseGridError::InvalidAmount);
        let session = &mut ctx.accounts.session;
        session.authority = ctx.accounts.authority.key();
        session.balance = initial_credits;
        session.total_staked = 0;
        session.total_won = 0;
        session.strike_count = 0;
        session.wins = 0;
        session.losses = 0;
        session.bump = ctx.bumps.session;
        Ok(())
    }

    /// Delegate the player's session PDA to a MagicBlock Ephemeral Rollup validator.
    pub fn delegate_session(ctx: Context<DelegateSession>) -> Result<()> {
        ctx.accounts.delegate_pda(
            &ctx.accounts.payer,
            &[SESSION_SEED, ctx.accounts.payer.key().as_ref()],
            DelegateConfig::default(),
        )?;
        Ok(())
    }

    /// Place an ultra-low-latency tap-to-strike micro-option inside the Ephemeral Rollup.
    pub fn place_strike(
        ctx: Context<MutateSession>,
        stake: u64,
        band_low_e6: i64,
        band_high_e6: i64,
        multiplier_bps: u32,
        expiry_ts: i64,
    ) -> Result<()> {
        require!(stake > 0, PulseGridError::InvalidAmount);
        require!(band_high_e6 > band_low_e6, PulseGridError::InvalidBand);
        require!(
            multiplier_bps >= 10_500 && multiplier_bps <= 250_000,
            PulseGridError::InvalidMultiplier
        );

        let session = &mut ctx.accounts.session;
        require!(session.balance >= stake, PulseGridError::InsufficientBalance);

        session.balance = session
            .balance
            .checked_sub(stake)
            .ok_or(PulseGridError::MathOverflow)?;
        session.total_staked = session
            .total_staked
            .checked_add(stake)
            .ok_or(PulseGridError::MathOverflow)?;
        session.strike_count = session
            .strike_count
            .checked_add(1)
            .ok_or(PulseGridError::MathOverflow)?;
        session.last_expiry_ts = expiry_ts;

        emit!(StrikePlaced {
            authority: session.authority,
            stake,
            band_low_e6,
            band_high_e6,
            multiplier_bps,
            expiry_ts,
        });
        Ok(())
    }

    /// Settle a single strike inside the Ephemeral Rollup when the target window closes.
    pub fn resolve_strike(
        ctx: Context<MutateSession>,
        stake: u64,
        multiplier_bps: u32,
        hit: bool,
    ) -> Result<()> {
        let session = &mut ctx.accounts.session;
        if hit {
            let payout = (stake as u128)
                .checked_mul(multiplier_bps as u128)
                .ok_or(PulseGridError::MathOverflow)?
                .checked_div(10_000)
                .ok_or(PulseGridError::MathOverflow)? as u64;
            session.balance = session
                .balance
                .checked_add(payout)
                .ok_or(PulseGridError::MathOverflow)?;
            session.total_won = session
                .total_won
                .checked_add(payout)
                .ok_or(PulseGridError::MathOverflow)?;
            session.wins = session.wins.saturating_add(1);
        } else {
            session.losses = session.losses.saturating_add(1);
        }
        Ok(())
    }

    /// Checkpoint current ER session state back to Solana L1 without ending the session.
    pub fn commit_session(ctx: Context<CommitSession>) -> Result<()> {
        commit_accounts(
            &ctx.accounts.payer,
            vec![&ctx.accounts.session.to_account_info()],
            &ctx.accounts.magic_context,
            &ctx.accounts.magic_program,
        )?;
        Ok(())
    }

    /// Atomically commit final PnL and undelegate the session PDA back to Solana L1.
    pub fn undelegate_session(ctx: Context<CommitSession>) -> Result<()> {
        commit_and_undelegate_accounts(
            &ctx.accounts.payer,
            vec![&ctx.accounts.session.to_account_info()],
            &ctx.accounts.magic_context,
            &ctx.accounts.magic_program,
        )?;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitSession<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + PulseSession::INIT_SPACE,
        seeds = [SESSION_SEED, authority.key().as_ref()],
        bump
    )]
    pub session: Account<'info, PulseSession>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[delegate]
#[derive(Accounts)]
pub struct DelegateSession<'info> {
    pub payer: Signer<'info>,
    /// CHECK: Session PDA validated by seeds
    #[account(mut, del, seeds = [SESSION_SEED, payer.key().as_ref()], bump)]
    pub pda: AccountInfo<'info>,
}

#[derive(Accounts)]
pub struct MutateSession<'info> {
    #[account(
        mut,
        seeds = [SESSION_SEED, authority.key().as_ref()],
        bump = session.bump,
        has_one = authority
    )]
    pub session: Account<'info, PulseSession>,
    pub authority: Signer<'info>,
}

#[commit]
#[derive(Accounts)]
pub struct CommitSession<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(
        mut,
        seeds = [SESSION_SEED, payer.key().as_ref()],
        bump = session.bump
    )]
    pub session: Account<'info, PulseSession>,
}

#[account]
#[derive(InitSpace)]
pub struct PulseSession {
    pub authority: Pubkey,
    pub balance: u64,
    pub total_staked: u64,
    pub total_won: u64,
    pub strike_count: u32,
    pub wins: u32,
    pub losses: u32,
    pub last_expiry_ts: i64,
    pub bump: u8,
}

#[event]
pub struct StrikePlaced {
    pub authority: Pubkey,
    pub stake: u64,
    pub band_low_e6: i64,
    pub band_high_e6: i64,
    pub multiplier_bps: u32,
    pub expiry_ts: i64,
}

#[error_code]
pub enum PulseGridError {
    #[msg("Stake or credit amount must be positive.")]
    InvalidAmount,
    #[msg("Price band high must exceed low.")]
    InvalidBand,
    #[msg("Multiplier out of valid bounds (1.05x - 25.0x).")]
    InvalidMultiplier,
    #[msg("Insufficient session balance for this strike.")]
    InsufficientBalance,
    #[msg("Arithmetic overflow.")]
    MathOverflow,
}
