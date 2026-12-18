const messages = {
  en: {
    received:
      '*Order confirmed*\nThanks {first}! Order {id} is booked for {date}, {slot}.\nProducts: {items}\nTrack it: {link}',
    paid: '*Payment received*\n{amount} for order {id}. We will start arranging your flowers soon.',
    ready:
      '*Your flowers are ready*\nOrder {id}: {items}\nHere is how they look before they leave the studio: {link}',
    onway:
      '*On its way*\nOrder {id} ({items}) has left the studio for {recipient}. The courier will call before arriving.\nTrack it: {link}',
    delivered:
      '*Delivered*\nYour flowers reached {recipient} at {time}. Thank you for choosing Vendra.\nSave the date for next year: {remLink}',
    delayed:
      '*Running late*\nSorry {first}, order {id} will arrive later than planned.\nNew time: {slot}\nQuestions? Reply here.',
    cancelled:
      '*Order cancelled*\nOrder {id} was cancelled. Any payment is refunded within 3 working days.\nQuestions? Reply here.',
    reminder:
      "*{occasion} coming up*\n{name}'s {occasion} is on {date}. Order by 18:00 the day before for same-day delivery.\n{link}\nReply STOP to opt out."
  },
  fa: {
    received:
      '*سفارش ثبت شد*\n{first} عزیز، سفارش {id} برای {date}، {slot} ثبت شد.\nمحصولات: {items}\nپیگیری: {link}',
    paid: '*پرداخت تأیید شد*\n{amount} برای سفارش {id}. به‌زودی چیدن گل‌ها را شروع می‌کنیم.',
    ready: '*گل‌هایتان آماده است*\nسفارش {id}: {items}\nعکس دسته‌گل را قبل از ارسال ببینید: {link}',
    onway:
      '*در راه است*\nسفارش {id} ({items}) از استودیو برای {recipient} ارسال شد. پیک قبل از رسیدن تماس می‌گیرد.\nپیگیری: {link}',
    delivered:
      '*تحویل شد*\nگل‌ها ساعت {time} به {recipient} رسید. ممنون که وندرا را انتخاب کردید.\nیادآور برای سال بعد: {remLink}',
    delayed:
      '*کمی تأخیر داریم*\n{first} عزیز، پوزش می‌خواهیم؛ سفارش {id} دیرتر از برنامه می‌رسد.\nزمان جدید: {slot}\nسؤالی دارید؟ همین‌جا بنویسید.',
    cancelled:
      '*سفارش لغو شد*\nسفارش {id} لغو شد. هر مبلغی پرداخت کرده باشید تا ۳ روز کاری برمی‌گردد.\nسؤالی دارید؟ همین‌جا بنویسید.',
    reminder:
      '*{occasion} نزدیک است*\n{occasion} {name} {date} است. تا ساعت ۱۸ روز قبل سفارش دهید تا همان روز برسد.\n{link}\nبرای لغو، «لغو» بفرستید.'
  }
};

export default messages;
