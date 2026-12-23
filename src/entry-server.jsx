// Build-time only: renders a route to plain HTML for scripts/prerender.mjs. Never shipped to the browser.
import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import App from './App.jsx';

export async function render(url) {
    const errors = [];
    const { prelude } = await prerenderToNodeStream(
        <StrictMode>
            <StaticRouter location={url}>
                <App />
            </StaticRouter>
        </StrictMode>,
        { onError: error => { errors.push(error); } },
    );
    const chunks = [];
    for await (const chunk of prelude) {
        chunks.push(chunk);
    }
    return { html: Buffer.concat(chunks).toString('utf8'), errors };
}
