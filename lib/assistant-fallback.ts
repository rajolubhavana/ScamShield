/**
 * Curated answers used by the Safety Assistant when the AI Gateway is not
 * configured in the current environment (for example a local dev sandbox).
 * Responses are clearly labelled so users never mistake them for live AI output.
 */

const PREFIX =
  '**Built-in guidance** — the live AI model isn’t connected in this environment, so this answer comes from ScamShield’s curated safety notes.\n\n'

interface GuidanceEntry {
  id: string
  pattern: RegExp
  reply: string
}

const GUIDANCE: GuidanceEntry[] = [
  {
    id: 'otp',
    pattern: /\b(one[-\s]?time|otp|verification code|security code|2fa|two[-\s]?factor|\bpin\b|password)\b/i,
    reply: `**Short answer: no — never share a one-time code, PIN or password.**

One-time codes are the keys to your accounts. Banks, delivery companies and support teams will never ask you to read one out or type it into a page they sent you.

**If you already shared a code**
- Change that account's password now and sign out of other devices.
- Check the account for unfamiliar logins, payments or forwarding rules.
- Turn on two-factor authentication with an authenticator app.
- If the code protected a bank account, call your bank using the number on your card.

**Why they asked**
A code gives a scammer a live login. The story around it — verifying a payment, cancelling a charge, releasing a parcel — is just the distraction.`,
  },
  {
    id: 'clicked',
    pattern: /\b(clicked|click|opened|visited|entered (my|the) (details|password|card))\b/i,
    reply: `**Act quickly, but don’t panic.**

- Close the page and don’t enter anything else or install anything it offers.
- If you typed a password, change it now from the official app or website and enable two-factor authentication.
- If you entered card or bank details, call your bank using the number printed on your card and ask them to block the payment.
- Delete any file the site downloaded, and run an antivirus scan if something installed.
- Report the link to the platform it arrived on and to your local fraud reporting authority.

**If you only opened the page** without typing anything, the risk is usually low — closing it and watching your accounts is enough. You can also paste the link into ScamShield’s URL Checker for a breakdown of its red flags.`,
  },
  {
    id: 'money',
    pattern: /\b(sent money|sent \$|sent £|sent €|paid|transferred|transfer|gift ?card|wire|bank transfer)\b/i,
    reply: `**Call your bank immediately — speed matters most.**

- Contact your bank through the number on your card or inside the official app. Ask for an urgent recall or dispute of the transfer and say you were tricked into authorising it.
- If you paid by card, ask them to block the card and dispute the charge.
- If you sent gift cards, give the retailer the receipt and card numbers right away — they may be able to freeze the balance.
- Change passwords on any account whose details you shared.
- File a report with your local police or national fraud reporting centre; you'll need it for bank disputes or insurance.

**Be wary of “recovery services”** that promise to get your money back for an upfront fee. They are often the same scammers calling again.`,
  },
  {
    id: 'qr',
    pattern: /\b(qr|qr code)\b/i,
    reply: `**Check the destination before you trust the code.**

- A QR code is just a link in disguise. Scammers stick them over legitimate codes on parking meters, posters and restaurant tables, or send them in messages.
- Point your phone camera at the code and read the URL preview before opening anything. Be suspicious of shortened links, unusual endings like .top or .xyz, and addresses that imitate a brand.
- Never enter card details or passwords on a page opened from a QR code you didn’t expect.
- For payments, confirm the payee name and amount with the business directly.

You can upload the QR image to ScamShield’s QR Scanner to decode it safely and see its risk checks.`,
  },
  {
    id: 'website',
    pattern: /\b(fake website|website|web site|url|domain|site)\b/i,
    reply: `**Signals a site may be fake**

- **The address:** check the spelling carefully — \`paypa1.com\`, \`amazon-secure.top\` or extra words like “login-verify” are common tricks.
- **HTTPS is not proof:** the padlock only means the connection is encrypted. Scammers have padlocks too.
- **Pressure and pop-ups:** fake alerts, countdown timers or “your device is infected” messages.
- **Unusual payment requests:** wire transfers, gift cards or crypto on a shopping site.
- **Missing details:** no contact information, copied or broken text, or vague terms.

**Safe way to check**
Reach the service by typing its official address yourself or using its app. If you’re unsure, paste the link into ScamShield’s URL Checker for structural checks on the address.`,
  },
  {
    id: 'phishing',
    pattern: /\b(phishing|text message|texts?\b|sms|email|whatsapp|message|scam text|smishing)\b/i,
    reply: `**Red flags to scan for**

- **Urgency and threats:** “within 24 hours”, “account suspended”, “final notice”.
- **Requests for codes or passwords:** no legitimate organisation asks by text or email.
- **Unexpected links:** tap and hold to preview the full address before opening. Look for misspelled or hyphenated domains.
- **Too-good offers:** prizes, refunds and surveys you never entered.
- **Generic greetings:** “Dear customer” instead of your name.
- **New numbers from “family”** claiming a lost phone.

**What to do**
Don’t reply or tap links. Open the organisation’s official app or type its address yourself to check. Report and delete the message.

For a breakdown of the specific wording, paste the message into ScamShield’s Message Scanner.`,
  },
  {
    id: 'offers',
    pattern: /\b(job offer|job|investment|invest|crypto|romance|dating|work from home|salary|returns?)\b/i,
    reply: `**Too-good offers are the main warning sign.**

- **Job scams:** legitimate employers don’t ask you to pay for training, equipment or a background check, and they don’t send cheques for you to “buy supplies”. Never move money on an employer’s behalf.
- **Investment and crypto scams:** guaranteed high returns, pressure to act fast and unregulated platforms. Check the firm on your national financial regulator’s register.
- **Romance scams:** a relationship that quickly moves to emergencies, travel or investing is a red flag. Never send money to someone you haven’t met.

Research the company independently, talk to someone you trust before paying anything, and report suspected fraud to your bank and the platform it came from.`,
  },
]

const DEFAULT_REPLY = `**A quick safety check**

- Stop and look for pressure: threats, deadlines, prizes or secret-keeping.
- Never share passwords, PINs or one-time codes.
- Don’t tap links or call numbers in unexpected messages — open the official app instead.
- Verify money requests with the person by phone or in person.

**If you’ve already acted**
Contact your bank straight away, change any password you entered, and report the message or site to your local fraud authority.

**Check specific content**
The ScamShield scanning modules can run a message, screenshot, QR code or URL through transparent rule checks and show you exactly which red flags matched.`

export function buildGuidanceReply(userText: string): string {
  const matched = GUIDANCE.find((entry) => entry.pattern.test(userText))
  return `${PREFIX}${matched ? matched.reply : DEFAULT_REPLY}`
}
