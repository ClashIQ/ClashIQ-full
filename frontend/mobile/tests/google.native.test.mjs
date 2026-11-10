import assert from 'node:assert/strict';
import test from 'node:test';

async function provider(t, { platform = 'android', expoGo = false, web = 'web-client', ios = 'ios-client', result, error } = {}) {
  const oldWeb = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const oldIos = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = web;
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = ios;
  t.after(() => {
    if (oldWeb === undefined) delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    else process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = oldWeb;
    if (oldIos === undefined) delete process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
    else process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = oldIos;
  });
  const sdk = {
    configure: t.mock.fn(), hasPlayServices: t.mock.fn(async () => true), signOut: t.mock.fn(async () => null),
    signIn: t.mock.fn(async () => {
      if (error) throw error;
      return result ?? { type: 'success', data: { idToken: 'real-google-credential' } };
    }),
  };
  t.mock.module('expo-constants', {
    defaultExport: { executionEnvironment: expoGo ? 'storeClient' : 'standalone' },
    namedExports: { ExecutionEnvironment: { StoreClient: 'storeClient' } },
  });
  t.mock.module('react-native', { namedExports: { Platform: { OS: platform } } });
  t.mock.module('@react-native-google-signin/google-signin', {
    namedExports: {
      GoogleSignin: sdk,
      isCancelledResponse: response => response.type === 'cancelled',
      isErrorWithCode: cause => typeof cause?.code === 'string',
      statusCodes: { SIGN_IN_CANCELLED: 'cancelled', IN_PROGRESS: 'in-progress', PLAY_SERVICES_NOT_AVAILABLE: 'unavailable' },
    },
  });
  return { sdk, auth: await import(`../src/services/auth/google.ts?case=${encodeURIComponent(t.name)}`) };
}

test('Expo Go explains the unsupported flow without calling Google', async t => {
  const { sdk, auth } = await provider(t, { expoGo: true });
  await assert.rejects(auth.signInWithGoogle(), /Expo Go/);
  assert.equal(sdk.configure.mock.callCount(), 0);
  assert.equal(sdk.signIn.mock.callCount(), 0);
});

test('missing web client does not start sign-in', async t => {
  const { sdk, auth } = await provider(t, { web: '' });
  await assert.rejects(auth.signInWithGoogle(), /not available yet/);
  assert.equal(sdk.signIn.mock.callCount(), 0);
});

test('iOS requires its native client ID', async t => {
  const { sdk, auth } = await provider(t, { platform: 'ios', ios: '' });
  await assert.rejects(auth.signInWithGoogle(), /not available yet/);
  assert.equal(sdk.signIn.mock.callCount(), 0);
});

test('Android returns the SDK credential and clears the Google session on logout', async t => {
  const { sdk, auth } = await provider(t);
  assert.equal(await auth.signInWithGoogle(), 'real-google-credential');
  assert.equal(sdk.hasPlayServices.mock.callCount(), 1);
  assert.equal(sdk.configure.mock.calls[0].arguments[0].webClientId, 'web-client');
  await auth.clearGoogleSession();
  assert.equal(sdk.signOut.mock.callCount(), 1);
});

test('canceling the chooser returns no credential', async t => {
  const { auth } = await provider(t, { result: { type: 'cancelled', data: null } });
  assert.equal(await auth.signInWithGoogle(), null);
});

test('a missing ID token is rejected instead of generating a fake credential', async t => {
  const { auth } = await provider(t, { result: { type: 'success', data: { idToken: null } } });
  await assert.rejects(auth.signInWithGoogle(), /did not return/);
});

test('SDK cancellation errors do not become failed authentication', async t => {
  const { auth } = await provider(t, { error: { code: 'cancelled' } });
  assert.equal(await auth.signInWithGoogle(), null);
});

test('unavailable Play services produce an actionable message', async t => {
  const { auth } = await provider(t, { error: { code: 'unavailable' } });
  await assert.rejects(auth.signInWithGoogle(), /Google Play services are unavailable/);
});
