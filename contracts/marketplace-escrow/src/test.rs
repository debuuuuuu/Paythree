#![cfg(test)]
extern crate std;
use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token, Address, BytesN, Env,
};

struct Fixture<'a> {
    client: MarketplaceEscrowClient<'a>,
    token: Address,
    buyer: Address,
    seller: Address,
    id: BytesN<32>,
    terms: BytesN<32>,
    evidence: BytesN<32>,
}

fn setup(env: &Env) -> Fixture<'_> {
    env.mock_all_auths();
    env.ledger().set_timestamp(1000);
    let admin = Address::generate(env);
    let token = env.register_stellar_asset_contract_v2(admin).address();
    let buyer = Address::generate(env);
    let seller = Address::generate(env);
    let verifier = Address::generate(env);
    token::StellarAssetClient::new(env, &token).mint(&buyer, &1000);
    let contract = env.register(MarketplaceEscrow, (token.clone(), verifier.clone()));
    Fixture {
        client: MarketplaceEscrowClient::new(env, &contract),
        token,
        buyer,
        seller,
        id: BytesN::from_array(env, &[1; 32]),
        terms: BytesN::from_array(env, &[2; 32]),
        evidence: BytesN::from_array(env, &[3; 32]),
    }
}

#[test]
fn release_requires_submission_matching_evidence_and_one_settlement() {
    let env = Env::default();
    let f = setup(&env);
    f.client
        .fund(&f.buyer, &f.seller, &f.id, &250, &2000, &f.terms);
    let token = token::Client::new(&env, &f.token);
    assert_eq!(token.balance(&f.buyer), 750);
    assert!(f
        .client
        .try_fund(&f.buyer, &f.seller, &f.id, &250, &2000, &f.terms)
        .is_err());
    assert!(f.client.try_release(&f.buyer, &f.id, &f.evidence).is_err());
    f.client.submit(&f.buyer, &f.id, &f.evidence);
    assert!(f.client.try_release(&f.buyer, &f.id, &f.terms).is_err());
    env.set_auths(&[]);
    assert!(f.client.try_release(&f.buyer, &f.id, &f.evidence).is_err());
    env.mock_all_auths();
    f.client.release(&f.buyer, &f.id, &f.evidence);
    assert_eq!(token.balance(&f.seller), 250);
    assert_eq!(f.client.earnings(&f.seller), 250);
    assert_eq!(f.client.get_job(&f.buyer, &f.id).state, State::Released);
    assert!(f.client.try_release(&f.buyer, &f.id, &f.evidence).is_err());
    assert!(f.client.try_refund_expired(&f.buyer, &f.id).is_err());
}

#[test]
fn dispute_can_refund_and_never_pay_twice() {
    let env = Env::default();
    let f = setup(&env);
    f.client
        .fund(&f.buyer, &f.seller, &f.id, &300, &2000, &f.terms);
    f.client.submit(&f.buyer, &f.id, &f.evidence);
    f.client.dispute(&f.buyer, &f.id);
    assert!(f.client.try_release(&f.buyer, &f.id, &f.evidence).is_err());
    f.client.resolve(&f.buyer, &f.id, &f.evidence, &false);
    assert_eq!(token::Client::new(&env, &f.token).balance(&f.buyer), 1000);
    assert_eq!(f.client.earnings(&f.seller), 0);
    assert!(f
        .client
        .try_resolve(&f.buyer, &f.id, &f.evidence, &true)
        .is_err());
}

#[test]
fn expiration_refunds_even_a_disputed_job() {
    let env = Env::default();
    let f = setup(&env);
    f.client
        .fund(&f.buyer, &f.seller, &f.id, &400, &2000, &f.terms);
    f.client.submit(&f.buyer, &f.id, &f.evidence);
    f.client.dispute(&f.buyer, &f.id);
    assert!(f.client.try_refund_expired(&f.buyer, &f.id).is_err());
    env.ledger().set_timestamp(2000);
    assert!(f
        .client
        .try_resolve(&f.buyer, &f.id, &f.evidence, &true)
        .is_err());
    env.set_auths(&[]);
    f.client.refund_expired(&f.buyer, &f.id);
    assert_eq!(token::Client::new(&env, &f.token).balance(&f.buyer), 1000);
}

#[test]
fn failed_transfer_rolls_back_job_creation() {
    let env = Env::default();
    let f = setup(&env);
    assert!(f
        .client
        .try_fund(&f.buyer, &f.seller, &f.id, &1001, &2000, &f.terms)
        .is_err());
    assert!(f.client.try_get_job(&f.buyer, &f.id).is_err());
    assert_eq!(token::Client::new(&env, &f.token).balance(&f.buyer), 1000);
    assert_eq!(f.client.earnings(&f.seller), 0);
}
