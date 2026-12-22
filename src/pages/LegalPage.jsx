import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

// Privacy, Terms and Cookies. The text comes from the "Jux Studio website policies" draft.
// Sam's call (2026-12-21): the name is Jux Studio LLC, no mailing address or email on the site; people reach us through the contact form.
const EFFECTIVE = 'December 21, 2026';

const ext = { target: '_blank', rel: 'noopener noreferrer' };
const A = ({ href, children }) => (
    <a href={href} {...ext} className="underline decoration-white/30 underline-offset-4 hover:decoration-white/70">{children}</a>
);
const In = ({ to, children }) => (
    <Link to={to} className="underline decoration-white/30 underline-offset-4 hover:decoration-white/70">{children}</Link>
);
const contactForm = <In to="/contact">contact form</In>;

function Table({ head, rows }) {
    return (
        <div className="my-6 overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-left" style={{ fontSize: 'var(--text-sm)' }}>
                <thead>
                    <tr className="bg-white/5 text-white/50">
                        {head.map((cell) => <th key={cell} className="px-4 py-3 font-medium">{cell}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={i} className="border-t border-white/10">
                            {row.map((cell, j) => <td key={j} className="px-4 py-3 align-top">{cell}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

const H = ({ children }) => (
    <h2 className="mt-12 mb-3 text-white" style={{ fontSize: 'var(--text-h6)', fontWeight: 500 }}>{children}</h2>
);
const P = ({ children }) => <p className="mb-4 leading-relaxed">{children}</p>;

const pages = {
    privacy: {
        title: 'Privacy Policy',
        body: (
            <>
                <P>This policy explains what Jux Studio LLC (&ldquo;Jux Studio&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) collects when you visit www.juxstudio.com, why we collect it, and the choices you have.</P>

                <H>Information we collect</H>
                <P><strong className="text-white">What you send us.</strong> When you submit the contact form, we receive your name, email, company, phone number, message, the services you selected, your budget and timeline, and whether you asked for studio updates.</P>
                <P><strong className="text-white">What is collected automatically.</strong> We use Google Analytics to understand how people use the site. It collects information such as pages viewed, clicks, scrolling, device and browser type, approximate location, and how you reached the site. Our hosting provider also processes technical information, such as IP addresses, to deliver the site and keep it secure.</P>

                <H>How we use it</H>
                <ul className="mb-4 list-disc space-y-2 pl-5">
                    <li>To reply to your inquiry and prepare estimates</li>
                    <li>To send occasional studio updates, if you asked for them</li>
                    <li>To understand and improve how the site performs</li>
                    <li>To protect the site and meet legal obligations</li>
                </ul>

                <H>Who we share it with</H>
                <P>We do not sell your personal information or share it for targeted advertising. We use these service providers to run the site:</P>
                <Table
                    head={['Provider', 'What it does']}
                    rows={[
                        [<A href="https://formspree.io/legal/privacy-policy/">Formspree</A>, 'Receives contact form submissions and passes them to us'],
                        [<A href="https://policies.google.com/privacy">Google Analytics</A>, 'Measures how the site is used'],
                        [<A href="https://vercel.com/legal/privacy-policy">Vercel</A>, 'Hosts the site'],
                    ]}
                />
                <P>The site also loads fonts and visual effects from Google Fonts, Fontshare and Unicorn Studio. Like any website request, these receive technical information such as your IP address.</P>
                <P>We may also share information if the law requires it, to protect our rights, or as part of a sale or merger of the business.</P>

                <H>Cookies and tracking</H>
                <P>Google Analytics sets cookies in your browser. Our <In to="/cookies">Cookie Policy</In> lists them and explains how to turn them off. Google may collect information about your visits to this site and others that use its services.</P>
                <P>Our site does not currently change its behavior in response to browser &ldquo;Do Not Track&rdquo; signals.</P>

                <H>How long we keep it</H>
                <P>We keep inquiries for 24 months, unless we need them longer for a project, a legal obligation or a dispute. Analytics information is kept according to our Google Analytics settings.</P>

                <H>Your choices</H>
                <P>You can ask to see, correct or delete the personal information we hold about you by writing to us through the {contactForm}. You can opt out of studio updates at any time the same way. Depending on where you live, you may have additional rights under local law. We will not treat you differently for using them.</P>

                <H>Where information is processed</H>
                <P>Our service providers may process information in the United States and other countries.</P>

                <H>Children</H>
                <P>This site is meant for businesses. We do not knowingly collect personal information from children under 13. If you believe a child has sent us information, contact us and we will delete it.</P>

                <H>Security</H>
                <P>We take reasonable steps to protect your information, but no website or online transmission is completely secure.</P>

                <H>Changes to this policy</H>
                <P>If we change this policy, we will post the new version here and update the effective date.</P>

                <H>Contact</H>
                <P>Jux Studio LLC. Reach us through the {contactForm}.</P>
            </>
        ),
    },
    cookies: {
        title: 'Cookie Policy',
        body: (
            <>
                <P>Cookies are small text files a website saves in your browser. We use analytics cookies to learn how people use www.juxstudio.com, so we can improve it.</P>

                <H>Cookies we use</H>
                <Table
                    head={['Cookie', 'Set by', 'Purpose', 'Lasts up to']}
                    rows={[
                        ['_ga', 'Google Analytics', 'Tells visitors apart', '2 years'],
                        ['_ga_VNJJB8K4ZS', 'Google Analytics', 'Remembers the state of your visit', '2 years'],
                    ]}
                />
                <P>These are <A href="https://support.google.com/analytics/answer/11397207">Google&rsquo;s default durations</A>. Your browser may delete them sooner. We do not use advertising cookies.</P>

                <H>How to turn cookies off</H>
                <ul className="mb-4 list-disc space-y-2 pl-5">
                    <li>Block or delete cookies in your browser settings. The site will still work.</li>
                    <li>Install <A href="https://tools.google.com/dlpage/gaoptout">Google&rsquo;s Analytics opt-out add-on</A> for your browser.</li>
                </ul>

                <H>Changes and questions</H>
                <P>If the cookies we use change, we will update this page and its effective date. Questions can go through the {contactForm}.</P>
            </>
        ),
    },
    terms: {
        title: 'Terms & Conditions',
        body: (
            <>
                <P>These terms cover your use of www.juxstudio.com, run by Jux Studio LLC (&ldquo;Jux Studio&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the site, you agree to them. If you do not agree, please do not use the site.</P>

                <H>Client projects</H>
                <P>These terms cover the website only. Project work is governed by the separate written agreement we sign with each client. If the two conflict, the project agreement applies.</P>

                <H>Prices and estimates</H>
                <P>Prices on the site are starting points, not offers. The final price depends on scope. Sending an inquiry does not create a contract or oblige either of us to work together.</P>

                <H>Our content</H>
                <P>The site&rsquo;s design, text, code, images, 3D work and video belong to Jux Studio, our clients or our licensors. You may view and link to the site. You may not copy, sell, modify or reuse its content without written permission.</P>
                <P>Client names, logos and products shown on the site belong to their owners.</P>

                <H>What you send us</H>
                <P>Please send only information you have the right to share. Do not send confidential material through the contact form. If your project needs a confidentiality agreement, ask for one first.</P>

                <H>Acceptable use</H>
                <P>Do not break the law, disrupt the site, try to access it without permission, send malware or spam, or impersonate anyone.</P>

                <H>Links to other sites</H>
                <P>We may link to sites we do not control. We are not responsible for their content or practices.</P>

                <H>No warranties</H>
                <P>The site is provided &ldquo;as is&rdquo;. We try to keep it accurate and available, but we do not guarantee that it will be error-free, uninterrupted or complete.</P>

                <H>Limit of liability</H>
                <P>To the extent the law allows, Jux Studio is not liable for indirect, incidental or consequential losses arising from your use of the site. Nothing in these terms limits liability that cannot legally be limited.</P>

                <H>Governing law</H>
                <P>The laws of Michigan govern these terms, without regard to its conflict of law rules. Disputes will be handled by the state or federal courts located there.</P>

                <H>Changes and contact</H>
                <P>We may update these terms by posting a new version with a new effective date. Questions can go through the {contactForm}.</P>
            </>
        ),
    },
};

export default function LegalPage({ doc }) {
    const page = pages[doc];

    useEffect(() => {
        const before = document.title;
        document.title = `${page.title} | Jux Studio`;
        return () => { document.title = before; };
    }, [page.title]);

    return (
        <div className="min-h-screen bg-black text-white/70">
            <Navbar />
            <main className="mx-auto max-w-[720px] px-6 pb-24 pt-36 md:pt-44">
                <h1 className="mb-3 text-white" style={{ fontSize: 'var(--text-h3)', fontWeight: 500, letterSpacing: '-0.02em' }}>{page.title}</h1>
                <p className="mb-10 text-white/40" style={{ fontSize: 'var(--text-sm)' }}>Effective date: {EFFECTIVE}</p>
                {page.body}
            </main>
            <Footer />
        </div>
    );
}
