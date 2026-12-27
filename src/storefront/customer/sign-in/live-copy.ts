export function liveCustomerCopy(lang: string) {
  return lang.split('-')[0] === 'fa'
    ? {
        signIn: 'ورود',
        account: 'حساب کاربری',
        signOut: 'خروج',
        loading: 'در حال بارگیری حساب…',
        guest: 'برای مشاهده حساب خود وارد شوید.',
        retry: 'تلاش دوباره',
        changed: 'حساب تغییر کرده است. دوباره تلاش کنید.',
        saved: 'ذخیره‌ها',
        orders: 'سفارش‌ها',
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
        loading: 'Loading account…',
        guest: 'Sign in to see your account.',
        retry: 'Try again',
        changed: 'Your account has changed. Try again.',
        saved: 'Saved',
        orders: 'Orders',
        email: 'Email',
        password: 'Password',
        invalid: 'We couldn’t sign you in with that email and password.',
        limited: 'Too many attempts. Try again shortly.',
        unavailable: 'Account access is temporarily unavailable. Try again.'
      };
}
