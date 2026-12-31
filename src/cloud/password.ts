// Which passwords are refused when someone makes an account. The length matters most; no rules about symbols or capitals.
export const MIN = 10;
const COMMON = 'password passw0rd qwerty qwertyuiop asdfghjkl zxcvbnm iloveyou sunshine princess football baseball superman batman dragon monkey letmein welcome trustno1 whatever starwars pokemon liverpool chelsea arsenal barcelona cricket srilanka colombo lanka kandy secret master computer internet samsung iphone android google facebook youtube fitness workout exercise formflow bodybuilding abc123 a1b2c3 changeme admin administrator testing testtest hello mother father family loveyou lovely flower jesus angel michael jordan charlie shadow killer summer winter spring autumn freedom'.split(' ');
export function weak(pw: string, email = ''): string | null {
  const s = pw.toLowerCase(), plain = s.replace(/@/g, 'a').replace(/\$/g, 's').replace(/[^a-z0-9]/g, ''), me = email.toLowerCase().split('@')[0];
  if (pw.length < MIN) return `Use at least ${MIN} characters. Three words you can remember work well.`;
  if (new Set(s).size < 5) return 'This repeats the same characters. Choose something harder to guess.';
  if ('01234567890123456789 98765432109876543210 abcdefghijklmnopqrstuvwxyz qwertyuiopasdfghjklzxcvbnm'.split(' ').some(r => r.includes(plain))) return 'This is a simple row of keys. Choose something harder to guess.';
  if (me.length > 3 && plain.includes(me.replace(/[^a-z0-9]/g, '')) && plain.length - me.length < 6) return 'This is too close to your email address.';
  // a common word with only a few characters around it
  if (COMMON.some(w => plain.includes(w) && plain.length - w.length < 5)) return 'This is one of the first passwords people try. Add another word or two.';
  return null;
}
