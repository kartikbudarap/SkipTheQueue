const crypto = require('crypto');
const nodemailer = require('nodemailer');

const OTP = require('../models/OTP');

const OTP_LIFETIME_IN_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const emailTransporter = nodemailer.createTransport({
  service: 'gmail',
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 15_000,
  auth: {
    user: process.env.EMAIL_USER,
    // Gmail app passwords may be copied with spaces, but SMTP needs them removed.
    pass: (process.env.EMAIL_PASS || '').replace(/\s/g, '')
  }
});

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function getOtpSecret() {
  const secret = process.env.OTP_SECRET || process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('OTP_SECRET or JWT_SECRET must be configured');
  }

  return secret;
}

function hashOTP(otp) {
  return crypto
    .createHmac('sha256', getOtpSecret())
    .update(String(otp))
    .digest('hex');
}

function matchesOTP(candidate, expectedHash) {
  const candidateHash = Buffer.from(hashOTP(candidate), 'hex');
  const storedHash = Buffer.from(expectedHash || '', 'hex');

  return candidateHash.length === storedHash.length
    && crypto.timingSafeEqual(candidateHash, storedHash);
}

function buildOTPEmail(type, otp) {
  const isPasswordReset = type === 'password_reset';
  const code = String(otp);
  const currentYear = new Date().getFullYear();
  const copy = isPasswordReset
    ? {
      subject: 'Reset your Campus Canteen password',
      preheader: `Use ${code} to reset your Campus Canteen password.`,
      eyebrow: 'Password reset',
      title: 'Reset your password',
      message: 'We received a request to reset the password for your Campus Canteen account.',
      instruction: 'Enter this verification code to continue:',
      ignored: 'If you did not request a password reset, you can safely ignore this email. Your password will stay unchanged.'
    }
    : {
      subject: 'Verify your Campus Canteen email',
      preheader: `Use ${code} to verify your Campus Canteen email.`,
      eyebrow: 'Welcome to Campus Canteen',
      title: 'Verify your email',
      message: 'You are one quick step away from ordering ahead and skipping the campus queue.',
      instruction: 'Enter this verification code to finish creating your account:',
      ignored: 'If you did not create a Campus Canteen account, you can safely ignore this email.'
    };

  return {
    subject: copy.subject,
    text: [
      'Campus Canteen',
      copy.title,
      '',
      copy.message,
      copy.instruction,
      '',
      code,
      '',
      'This code expires in 10 minutes.',
      'Never share this code with anyone.',
      '',
      copy.ignored
    ].join('\n'),
    html: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>${copy.subject}</title>
    <style>
      @media only screen and (max-width: 480px) {
        .email-shell { padding: 20px 10px !important; }
        .email-card-content { padding-left: 22px !important; padding-right: 22px !important; }
        .email-title { font-size: 28px !important; line-height: 34px !important; }
        .email-code { padding-left: 6px !important; font-size: 32px !important; line-height: 40px !important; letter-spacing: 6px !important; }
      }
    </style>
  </head>
  <body style="margin:0; padding:0; background-color:#f3f0e9; color:#17211b;">
    <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent; mso-hide:all;">
      ${copy.preheader}
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%; background-color:#f3f0e9; border-collapse:collapse;">
      <tr>
        <td class="email-shell" align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%; max-width:600px; border-collapse:separate;">
            <tr>
              <td style="padding:0 4px 20px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
                  <tr>
                    <td width="44" height="44" align="center" valign="middle" style="width:44px; height:44px; border-radius:14px; background-color:#ef6a3a; color:#ffffff; font-family:Arial,sans-serif; font-size:18px; font-weight:800;">
                      CC
                    </td>
                    <td style="padding-left:12px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
                      <div style="font-size:17px; line-height:22px; font-weight:800; letter-spacing:-0.3px; color:#17211b;">Campus Canteen</div>
                      <div style="font-size:11px; line-height:16px; font-weight:700; letter-spacing:1.5px; text-transform:uppercase; color:#8a928c;">Order ahead</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="overflow:hidden; border:1px solid #e5dfd5; border-top:5px solid #ef6a3a; border-radius:24px; background-color:#fffdf9; box-shadow:0 18px 50px rgba(31,38,33,0.08);">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%; border-collapse:collapse;">
                  <tr>
                    <td class="email-card-content" style="padding:42px 40px 18px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
                      <div style="margin:0 0 14px; font-size:11px; line-height:16px; font-weight:800; letter-spacing:1.7px; text-transform:uppercase; color:#d9562d;">${copy.eyebrow}</div>
                      <h1 class="email-title" style="margin:0; font-size:32px; line-height:38px; font-weight:850; letter-spacing:-1px; color:#17211b;">${copy.title}</h1>
                      <p style="margin:16px 0 0; font-size:16px; line-height:26px; color:#5e6962;">${copy.message}</p>
                      <p style="margin:8px 0 0; font-size:16px; line-height:26px; color:#5e6962;">${copy.instruction}</p>
                    </td>
                  </tr>
                  <tr>
                    <td class="email-card-content" style="padding:14px 40px 12px;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%; border-collapse:separate; border-radius:18px; background-color:#17211b;">
                        <tr>
                          <td align="center" style="padding:24px 16px 22px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
                            <div style="margin:0 0 8px; font-size:10px; line-height:14px; font-weight:800; letter-spacing:1.8px; text-transform:uppercase; color:#aeb8b1;">Your verification code</div>
                            <div class="email-code" style="padding-left:9px; font-family:'Courier New',Courier,monospace; font-size:40px; line-height:48px; font-weight:800; letter-spacing:9px; color:#ff946c;">${code}</div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td class="email-card-content" style="padding:12px 40px 40px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%; border-collapse:separate; border-radius:16px; background-color:#fff4e8;">
                        <tr>
                          <td width="44" valign="top" style="width:44px; padding:16px 0 16px 16px; font-size:20px; line-height:24px;">&#9201;</td>
                          <td style="padding:16px 16px 16px 8px;">
                            <div style="font-size:13px; line-height:19px; font-weight:800; color:#9a431f;">Expires in 10 minutes</div>
                            <div style="margin-top:2px; font-size:12px; line-height:18px; color:#a85d3c;">For your security, never share this code with anyone.</div>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:22px 0 0; font-size:12px; line-height:19px; color:#7a847d;">${copy.ignored}</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px 20px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
                <p style="margin:0; font-size:11px; line-height:18px; color:#8a928c;">&copy; ${currentYear} Campus Canteen &middot; Built for busy campus days.</p>
                <p style="margin:4px 0 0; font-size:10px; line-height:16px; color:#a3aaa5;">This is an automated security email. Please do not reply.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
  };
}

function generateOTP() {
  return crypto.randomInt(100_000, 1_000_000).toString();
}

async function sendOTP(email, otp, type = 'password_reset') {
  try {
    const { subject, text, html } = buildOTPEmail(type, otp);

    await emailTransporter.sendMail({
      from: {
        name: 'Campus Canteen',
        address: process.env.EMAIL_USER
      },
      to: email,
      subject,
      text,
      html
    });

    return true;
  } catch (error) {
    console.error('OTP email delivery failed:', error.message);

    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[DEV OTP] ${email}: ${otp}`);
      return false;
    }

    throw new Error('Unable to send the verification email. Please try again.');
  }
}

async function storeOTP(email, otp, type) {
  try {
    const normalizedEmail = normalizeEmail(email);

    // Only the newest code should work, so invalidate every older unused code.
    await OTP.updateMany(
      { email: normalizedEmail, type, used: false },
      { used: true }
    );

    return await OTP.create({
      email: normalizedEmail,
      otpHash: hashOTP(otp),
      type,
      expiresAt: new Date(Date.now() + OTP_LIFETIME_IN_MS)
    });
  } catch {
    throw new Error('Failed to store OTP');
  }
}

async function verifyOTP(email, otp, type) {
  try {
    const otpDocument = await OTP.findOne({
      email: normalizeEmail(email),
      type,
      used: false,
      expiresAt: { $gt: new Date() }
    })
      .sort({ createdAt: -1 })
      .select('+otpHash');

    if (!otpDocument || otpDocument.attempts >= MAX_OTP_ATTEMPTS) {
      throw new Error('Invalid or expired OTP');
    }

    if (!matchesOTP(otp, otpDocument.otpHash)) {
      otpDocument.attempts += 1;

      if (otpDocument.attempts >= MAX_OTP_ATTEMPTS) {
        otpDocument.used = true;
      }

      await otpDocument.save();
      throw new Error('Invalid or expired OTP');
    }

    return otpDocument;
  } catch (error) {
    if (error.message === 'Invalid or expired OTP') {
      throw error;
    }

    throw new Error('OTP verification failed');
  }
}

async function consumeOTP(email, otp, type) {
  const otpDocument = await emailService.verifyOTP(email, otp, type);

  // The conditional update prevents two requests from consuming one OTP.
  const consumedOTP = await OTP.findOneAndUpdate(
    { _id: otpDocument._id, used: false },
    { $set: { used: true } },
    { new: true }
  );

  if (!consumedOTP) {
    throw new Error('OTP has already been used');
  }

  return true;
}

async function cleanupExpiredOTPs() {
  try {
    return await OTP.deleteMany({ expiresAt: { $lt: new Date() } });
  } catch {
    return undefined;
  }
}

const emailService = {
  buildOTPEmail,
  generateOTP,
  sendOTP,
  storeOTP,
  verifyOTP,
  consumeOTP,
  cleanupExpiredOTPs
};

module.exports = emailService;
