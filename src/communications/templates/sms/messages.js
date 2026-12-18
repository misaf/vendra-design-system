const messages = {
  en: {
    received:
      'Vendra: Thanks {first}! Order {id} ({items}) is confirmed for {date}, {slot}. Track it: {link}',
    paid: 'Vendra: Payment of {amount} for order {id} received. We will start arranging your flowers soon.',
    ready: 'Vendra: {first}, order {id} ({items}) is ready. See the photo before it leaves: {link}',
    onway:
      'Vendra: Order {id} ({items}) is on its way to {recipient}. The courier will call before arriving. {link}',
    delivered:
      'Vendra: Delivered to {recipient} at {time}. Thank you! Save the date for next year: {remLink}',
    delayed:
      'Vendra: Sorry {first}, order {id} is running late. New time: {slot}. Questions? WhatsApp {wa}',
    cancelled:
      'Vendra: Order {id} was cancelled. Any payment is refunded within 3 working days. Questions? WhatsApp {wa}',
    reminder:
      "Vendra: {name}'s {occasion} is on {date}. Order by 18:00 the day before for same-day delivery: {link} Reply STOP to opt out"
  },
  fa: {
    received:
      'وندرا: {first} عزیز، سفارش {id} ({items}) ثبت شد. ارسال: {date}، {slot}. پیگیری: {link}',
    paid: 'وندرا: پرداخت {amount} برای سفارش {id} تأیید شد. به‌زودی چیدن گل‌ها را شروع می‌کنیم.',
    ready:
      'وندرا: {first} عزیز، سفارش {id} ({items}) آماده است. عکس را قبل از ارسال ببینید: {link}',
    onway:
      'وندرا: سفارش {id} ({items}) در راه {recipient} است. پیک قبل از رسیدن تماس می‌گیرد. {link}',
    delivered: 'وندرا: ساعت {time} به {recipient} تحویل شد. ممنونیم! یادآور سال بعد: {remLink}',
    delayed:
      'وندرا: {first} عزیز، پوزش می‌خواهیم؛ سفارش {id} دیرتر می‌رسد. زمان جدید: {slot}. سؤال: واتساپ {wa}',
    cancelled:
      'وندرا: سفارش {id} لغو شد. هر مبلغی پرداخت کرده باشید تا ۳ روز کاری برمی‌گردد. سؤال: واتساپ {wa}',
    reminder:
      'وندرا: {occasion} {name} {date} است. تا ساعت ۱۸ روز قبل سفارش دهید تا همان روز برسد: {link}\nلغو۱۱'
  }
};

export default messages;
