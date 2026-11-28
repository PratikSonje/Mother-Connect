export function isClerkConfigured(): boolean {
  const pubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || '';
  return (
    (pubKey.startsWith('pk_test_') || pubKey.startsWith('pk_live_')) &&
    pubKey.length > 15 &&
    !pubKey.includes('replace_with')
  );
}
