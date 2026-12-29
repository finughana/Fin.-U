const messages = {
  verify_email: ['Confirm your FIN. U email', 'verify', 'Confirm your email address'],
  reset_password: ['Reset your FIN. U password', 'reset', 'Choose a new password'],
};

export async function sendLink(to, purpose, token) {
  const [subject, page, label] = messages[purpose];
  // The token sits after # so it never reaches server logs.
  const url = `${process.env.APP_URL}/${page}#${token}`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html: `<p><a href="${url}">${label}</a></p><p>If you did not ask for this, ignore this email.</p>`,
    }),
  });
  if (!res.ok) throw new Error(`Email service returned ${res.status}`);
}
