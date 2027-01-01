
import { NextResponse } from 'next/server';
import { sendEmail } from '@/lib/email';
import { verifyEmail } from '@/lib/authEmail';
import jwt from 'jsonwebtoken';
import { authSecret } from '@/lib/authSecret';

export async function POST(request: Request) {
  try {
    const { name, email, username, password, company_name, phone, country, locale } = await request.json();

    // Basic validation: a business name or a contact name is enough.
    if (!(name || company_name) || !email || !username || !password) {
      return NextResponse.json(
        { error: 'Email, password and a business or contact name are required' },
        { status: 400 }
      );
    }

    // Forward to Django ERP API
    const djangoResponse = await fetch(
      `${process.env.NEXT_PUBLIC_NEJUM_API_URL}/authentication/api/create_web_client/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          username,
          password,
          company_name,
          phone,
          country,
        }),
      }
    );

    const data = await djangoResponse.json();

    if (!djangoResponse.ok) {
      return NextResponse.json(
        { error: data.error || 'Registration failed' },
        { status: djangoResponse.status }
      );
    }

    // User is created as inactive by Django API default (modified)
    console.log(`[Register] User created via Django API. Email verification required.`);

    // Generate JWT verification token
    const token = jwt.sign(
      { email, type: 'verify' },
      authSecret(),
      { expiresIn: '24h' }
    );

    // Send verification email
    const mail = verifyEmail(token, locale);
    await sendEmail(email, mail.subject, mail.html);

    return NextResponse.json({
      message: 'Registration successful. Please check your email to verify your account.',
      user: data
    }, { status: 201 });

  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
