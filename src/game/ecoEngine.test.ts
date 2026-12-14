import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_TRASH_COUNT,
  MIN_DONATION_COINS,
  TARGET_TREE_COUNT,
  applySortingReward,
  calculateAnnualCo2Kg,
  calculateEcoHealth,
  collectTrashAtPoint,
  createInitialCityState,
  createSortingDeck,
  isWaterPoint,
  plantTreeInState,
  pledgeCoinsToOrganization,
  spawnNewTrashWave,
} from './ecoEngine';

test('initial Seoul 11 state starts scorched with polluted lake and ocean', () => {
  const state = createInitialCityState();
  assert.equal(state.coins, 0);
  assert.equal(state.trees.length, 0);
  assert.equal(state.trash.length, INITIAL_TRASH_COUNT);
  assert.equal(calculateEcoHealth(state), 0);
});

test('collecting trash removes item, awards coins, and raises eco health', () => {
  const state = createInitialCityState();
  const target = state.trash[0];
  const res = collectTrashAtPoint(state, target.x + 5, target.y - 4);

  assert.ok(res.collected);
  assert.equal(res.collected.id, target.id);
  assert.equal(res.nextState.trash.length, INITIAL_TRASH_COUNT - 1);
  assert.equal(res.nextState.coins, target.coins);
  assert.equal(res.nextState.trashCleanedCount, 1);
  assert.ok(calculateEcoHealth(res.nextState) > 0);
});

test('planting a tree fails in water and succeeds on burned land with coin reward', () => {
  const state = createInitialCityState();

  // Ocean point should reject tree planting
  const waterAttempt = plantTreeInState(state, 500, 520, 'pine');
  assert.equal(waterAttempt.planted, null);
  assert.ok(waterAttempt.error);

  // Land point in park should succeed
  const landX = 600;
  const landY = 300;
  assert.equal(isWaterPoint(landX, landY), false);
  const landAttempt = plantTreeInState(state, landX, landY, 'oak', 1000);
  assert.ok(landAttempt.planted);
  assert.equal(landAttempt.nextState.trees.length, 1);
  assert.equal(landAttempt.nextState.coins, 25);
  assert.equal(calculateAnnualCo2Kg(landAttempt.nextState.trees), 24);
});

test('eco health reaches 100% when all initial trash is cleaned and 20 trees are planted', () => {
  let state = createInitialCityState();
  state = { ...state, trash: [] };

  for (let i = 0; i < TARGET_TREE_COUNT; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const x = 520 + col * 42;
    const y = 260 + row * 48;
    const res = plantTreeInState(state, x, y, 'pine', 2000 + i);
    assert.ok(res.planted, `Tree ${i} at (${x}, ${y}) should succeed: ${res.error}`);
    state = res.nextState;
  }

  assert.equal(calculateEcoHealth(state), 100);
});

test('pledging coins deducts balance, validates minimum, and records real org link', () => {
  let state = createInitialCityState();
  state = { ...state, coins: 120, totalCoinsEarned: 120 };

  const tooLow = pledgeCoinsToOrganization(state, 'sungai-watch', MIN_DONATION_COINS - 5);
  assert.equal(tooLow.record, null);
  assert.ok(tooLow.error);

  const tooHigh = pledgeCoinsToOrganization(state, 'sungai-watch', 200);
  assert.equal(tooHigh.record, null);
  assert.ok(tooHigh.error);

  const valid = pledgeCoinsToOrganization(state, 'sungai-watch', 100, '2026-12-14T10:00:00.000Z');
  assert.ok(valid.record);
  assert.equal(valid.nextState.coins, 20);
  assert.equal(valid.nextState.totalCoinsDonated, 100);
  assert.equal(valid.record.url, 'https://sungaiwatch.com/donate/');
  assert.equal(valid.nextState.donations.length, 1);
});

test('sorting mini-game reward and new trash wave work as expected', () => {
  const deck = createSortingDeck(3);
  assert.equal(deck.length, 9);

  const base = createInitialCityState();
  const sorted = applySortingReward(base, 9, 9);
  assert.equal(sorted.coinsAwarded, 220);
  assert.equal(sorted.nextState.coins, 220);

  const waved = spawnNewTrashWave(sorted.nextState, 1);
  assert.equal(waved.trash.length, INITIAL_TRASH_COUNT + 12);
});
