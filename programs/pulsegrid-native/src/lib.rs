use borsh::{BorshDeserialize, BorshSerialize};
use solana_program::{
    account_info::{next_account_info, AccountInfo},
    entrypoint,
    entrypoint::ProgramResult,
    msg,
    program_error::ProgramError,
    pubkey::Pubkey,
};

#[derive(BorshSerialize, BorshDeserialize, Debug)]
pub struct PulseSessionAccount {
    pub authority: Pubkey,
    pub balance: u64,
    pub total_strikes: u32,
    pub wins: u32,
    pub losses: u32,
    pub last_multiplier_bps: u32,
}

#[derive(BorshSerialize, BorshDeserialize, Debug)]
pub enum PulseInstruction {
    /// 0: Initialize session balance
    InitSession { initial_credits: u64 },
    /// 1: Place a 2D price x time tap-to-strike order
    PlaceStrike { stake: u64, multiplier_bps: u32 },
    /// 2: Resolve a strike (hit = true awards stake * multiplier_bps / 10_000)
    ResolveStrike { stake: u64, multiplier_bps: u32, hit: bool },
}

entrypoint!(process_instruction);

pub fn process_instruction(
    program_id: &Pubkey,
    accounts: &[AccountInfo],
    instruction_data: &[u8],
) -> ProgramResult {
    let accounts_iter = &mut accounts.iter();
    let session_account = next_account_info(accounts_iter)?;
    let authority = next_account_info(accounts_iter)?;

    if !authority.is_signer {
        return Err(ProgramError::MissingRequiredSignature);
    }
    if session_account.owner != program_id {
        msg!("PulseGrid: session account not owned by program");
        return Err(ProgramError::IncorrectProgramId);
    }

    let ix = PulseInstruction::try_from_slice(instruction_data)
        .map_err(|_| ProgramError::InvalidInstructionData)?;

    match ix {
        PulseInstruction::InitSession { initial_credits } => {
            if initial_credits == 0 {
                return Err(ProgramError::InvalidArgument);
            }
            let state = PulseSessionAccount {
                authority: *authority.key,
                balance: initial_credits,
                total_strikes: 0,
                wins: 0,
                losses: 0,
                last_multiplier_bps: 0,
            };
            state.serialize(&mut &mut session_account.data.borrow_mut()[..])?;
            msg!("PulseGrid: InitSession credits={}", initial_credits);
        }
        PulseInstruction::PlaceStrike { stake, multiplier_bps } => {
            let mut state = PulseSessionAccount::try_from_slice(&session_account.data.borrow())?;
            if state.authority != *authority.key {
                return Err(ProgramError::IllegalOwner);
            }
            if stake == 0
                || state.balance < stake
                || multiplier_bps < 10_500
                || multiplier_bps > 250_000
            {
                return Err(ProgramError::InvalidArgument);
            }
            state.balance = state.balance.saturating_sub(stake);
            state.total_strikes = state.total_strikes.saturating_add(1);
            state.last_multiplier_bps = multiplier_bps;
            state.serialize(&mut &mut session_account.data.borrow_mut()[..])?;
            msg!(
                "PulseGrid: PlaceStrike stake={} mult_bps={}",
                stake,
                multiplier_bps
            );
        }
        PulseInstruction::ResolveStrike {
            stake,
            multiplier_bps,
            hit,
        } => {
            let mut state = PulseSessionAccount::try_from_slice(&session_account.data.borrow())?;
            if state.authority != *authority.key {
                return Err(ProgramError::IllegalOwner);
            }
            if hit {
                let payout = ((stake as u128) * (multiplier_bps as u128) / 10_000) as u64;
                state.balance = state.balance.saturating_add(payout);
                state.wins = state.wins.saturating_add(1);
                msg!("PulseGrid: HIT payout={}", payout);
            } else {
                state.losses = state.losses.saturating_add(1);
                msg!("PulseGrid: MISS stake={}", stake);
            }
            state.serialize(&mut &mut session_account.data.borrow_mut()[..])?;
        }
    }

    Ok(())
}
