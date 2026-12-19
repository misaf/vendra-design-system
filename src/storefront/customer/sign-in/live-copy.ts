export function liveCustomerCopy(lang: string) {
  return lang.split('-')[0] === 'fa'
    ? {
        signIn: 'ورود',
        account: 'حساب کاربری',
        signOut: 'خروج',
        email: 'ایمیل',
        password: 'رمز عبور',
        invalid: 'ایمیل یا رمز عبور پذیرفته نشد.',
        limited: 'تعداد تلاش‌ها زیاد است. کمی بعد دوباره امتحان کنید.',
        unavailable: 'دسترسی به حساب ممکن نیست. دوباره تلاش کنید.'
      }
    : {
        signIn: 'Sign in',
        account: 'Account',
        signOut: 'Sign out',
        email: 'Email',
        password: 'Password',
        invalid: 'We couldn’t sign you in with that email and password.',
        limited: 'Too many attempts. Try again shortly.',
        unavailable: 'Account access is temporarily unavailable. Try again.'
      };
}
