#![no_std]
//! Opt-in marketplace escrow. The configured verifier decides disputes.

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, token, Address, BytesN, Env,
};

#[contract]
pub struct MarketplaceEscrow;

#[derive(Clone)]
#[contracttype]
enum Key {
    Token,
    Verifier,
    Job(Address, BytesN<32>),
    Earnings(Address),
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[contracttype]
pub enum State {
    Funded,
    Submitted,
    Disputed,
    Released,
    Refunded,
}

#[derive(Clone)]
#[contracttype]
pub struct Job {
    pub buyer: Address,
    pub seller: Address,
    pub amount: i128,
    pub deadline: u64,
    pub terms_hash: BytesN<32>,
    pub evidence_hash: Option<BytesN<32>>,
    pub state: State,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[contracterror]
#[repr(u32)]
pub enum Error {
    Missing = 1,
    Duplicate = 2,
    InvalidTerms = 3,
    WrongState = 4,
    Deadline = 5,
    EvidenceMismatch = 6,
    Overflow = 7,
}

const MAX_DURATION: u64 = 30 * 24 * 60 * 60;

fn save(env: &Env, key: &Key, job: &Job) {
    env.storage().persistent().set(key, job);
    let ttl = env.storage().max_ttl();
    env.storage().persistent().extend_ttl(key, ttl / 2, ttl);
}

fn load(env: &Env, buyer: &Address, id: &BytesN<32>) -> Result<Job, Error> {
    let key = Key::Job(buyer.clone(), id.clone());
    let job = env.storage().persistent().get(&key).ok_or(Error::Missing)?;
    let ttl = env.storage().max_ttl();
    env.storage().persistent().extend_ttl(&key, ttl / 2, ttl);
    Ok(job)
}

fn token_id(env: &Env) -> Address {
    env.storage().instance().get(&Key::Token).unwrap()
}

fn verifier(env: &Env) -> Address {
    env.storage().instance().get(&Key::Verifier).unwrap()
}

fn before_deadline(env: &Env, job: &Job) -> Result<(), Error> {
    if env.ledger().timestamp() >= job.deadline {
        return Err(Error::Deadline);
    }
    Ok(())
}

fn finish(env: &Env, id: &BytesN<32>, mut job: Job, release: bool) -> Result<(), Error> {
    job.state = if release {
        State::Released
    } else {
        State::Refunded
    };
    let key = Key::Job(job.buyer.clone(), id.clone());
    save(env, &key, &job);
    if release {
        let earnings_key = Key::Earnings(job.seller.clone());
        let previous: i128 = env.storage().persistent().get(&earnings_key).unwrap_or(0);
        let total = previous.checked_add(job.amount).ok_or(Error::Overflow)?;
        env.storage().persistent().set(&earnings_key, &total);
        let ttl = env.storage().max_ttl();
        env.storage()
            .persistent()
            .extend_ttl(&earnings_key, ttl / 2, ttl);
    }
    let recipient = if release { &job.seller } else { &job.buyer };
    token::Client::new(env, &token_id(env)).transfer(
        &env.current_contract_address(),
        recipient,
        &job.amount,
    );
    env.events().publish(
        (
            symbol_short!("escrow"),
            if release {
                symbol_short!("released")
            } else {
                symbol_short!("refunded")
            },
        ),
        (id.clone(), job.buyer, job.seller, job.amount),
    );
    Ok(())
}

#[contractimpl]
impl MarketplaceEscrow {
    pub fn __constructor(env: Env, token: Address, verifier: Address) {
        env.storage().instance().set(&Key::Token, &token);
        env.storage().instance().set(&Key::Verifier, &verifier);
        let ttl = env.storage().max_ttl();
        env.storage().instance().extend_ttl(ttl / 2, ttl);
    }

    // Read-only configuration for deployment verification.
    pub fn configuration(env: Env) -> (Address, Address) {
        (token_id(&env), verifier(&env))
    }

    pub fn fund(
        env: Env,
        buyer: Address,
        seller: Address,
        id: BytesN<32>,
        amount: i128,
        deadline: u64,
        terms_hash: BytesN<32>,
    ) -> Result<(), Error> {
        buyer.require_auth();
        let now = env.ledger().timestamp();
        if buyer == seller || amount <= 0 || deadline <= now || deadline - now > MAX_DURATION {
            return Err(Error::InvalidTerms);
        }
        let key = Key::Job(buyer.clone(), id.clone());
        if env.storage().persistent().has(&key) {
            return Err(Error::Duplicate);
        }
        let job = Job {
            buyer: buyer.clone(),
            seller,
            amount,
            deadline,
            terms_hash,
            evidence_hash: None,
            state: State::Funded,
        };
        save(&env, &key, &job);
        token::Client::new(&env, &token_id(&env)).transfer(
            &buyer,
            &env.current_contract_address(),
            &amount,
        );
        env.events().publish(
            (symbol_short!("escrow"), symbol_short!("funded")),
            (id, buyer, amount),
        );
        Ok(())
    }

    pub fn submit(
        env: Env,
        buyer: Address,
        id: BytesN<32>,
        evidence_hash: BytesN<32>,
    ) -> Result<(), Error> {
        let mut job = load(&env, &buyer, &id)?;
        job.seller.require_auth();
        before_deadline(&env, &job)?;
        if job.state != State::Funded {
            return Err(Error::WrongState);
        }
        job.evidence_hash = Some(evidence_hash);
        job.state = State::Submitted;
        save(&env, &Key::Job(buyer, id), &job);
        Ok(())
    }

    pub fn dispute(env: Env, buyer: Address, id: BytesN<32>) -> Result<(), Error> {
        buyer.require_auth();
        let mut job = load(&env, &buyer, &id)?;
        before_deadline(&env, &job)?;
        if job.state != State::Submitted {
            return Err(Error::WrongState);
        }
        job.state = State::Disputed;
        save(&env, &Key::Job(buyer, id), &job);
        Ok(())
    }

    pub fn release(
        env: Env,
        buyer: Address,
        id: BytesN<32>,
        evidence_hash: BytesN<32>,
    ) -> Result<(), Error> {
        verifier(&env).require_auth();
        let job = load(&env, &buyer, &id)?;
        before_deadline(&env, &job)?;
        if job.state != State::Submitted {
            return Err(Error::WrongState);
        }
        if job.evidence_hash.as_ref() != Some(&evidence_hash) {
            return Err(Error::EvidenceMismatch);
        }
        finish(&env, &id, job, true)
    }

    pub fn resolve(
        env: Env,
        buyer: Address,
        id: BytesN<32>,
        evidence_hash: BytesN<32>,
        pay_seller: bool,
    ) -> Result<(), Error> {
        verifier(&env).require_auth();
        let job = load(&env, &buyer, &id)?;
        before_deadline(&env, &job)?;
        if job.state != State::Disputed {
            return Err(Error::WrongState);
        }
        if job.evidence_hash.as_ref() != Some(&evidence_hash) {
            return Err(Error::EvidenceMismatch);
        }
        finish(&env, &id, job, pay_seller)
    }

    // Permissionless after the deadline. Funds always return to the recorded buyer.
    pub fn refund_expired(env: Env, buyer: Address, id: BytesN<32>) -> Result<(), Error> {
        let job = load(&env, &buyer, &id)?;
        if env.ledger().timestamp() < job.deadline {
            return Err(Error::Deadline);
        }
        if !matches!(
            job.state,
            State::Funded | State::Submitted | State::Disputed
        ) {
            return Err(Error::WrongState);
        }
        finish(&env, &id, job, false)
    }

    pub fn get_job(env: Env, buyer: Address, id: BytesN<32>) -> Result<Job, Error> {
        load(&env, &buyer, &id)
    }

    // Cumulative paid amount in token base units, not a withdrawable balance.
    pub fn earnings(env: Env, seller: Address) -> i128 {
        let key = Key::Earnings(seller);
        let total = env.storage().persistent().get(&key).unwrap_or(0);
        if env.storage().persistent().has(&key) {
            let ttl = env.storage().max_ttl();
            env.storage().persistent().extend_ttl(&key, ttl / 2, ttl);
        }
        total
    }
}

#[cfg(test)]
mod test;
