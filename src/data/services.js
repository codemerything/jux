// Services data for phone mockup section
export const phoneServices = [
    {
        id: 1,
        title: '3D Product Rendering',
        anchorId: 'service-3d-product-rendering',
        description: 'The image your launch page, investor deck, and retail buyer all need, built from a single file. No photoshoot. No retakes. No location scouts.',
        price: 'Project basis',
        stat: '0',
        statLabel: 'Reshoots Required',
        displayLabel: '3D RENDERING'
    },
    {
        id: 2,
        title: 'Animation & Motion',
        anchorId: 'service-animation-and-motion',
        description: 'Rotating views, hero reels, and micro-animations. Built for product pages, social, and anything that needs to move. Files delivered ready for use.',
        price: 'Project basis',
        stat: '60fps',
        statLabel: 'Delivered Standard',
        displayLabel: 'MOTION'
    },
    {
        id: 3,
        title: 'Packshot Sets',
        anchorId: 'service-packshot-sets',
        description: 'Every angle, every SKU, every colorway, consistent, clean, ready. When you reformulate or repackage, we update the files. Not the shoot.',
        price: 'Project basis',
        stat: '∞',
        statLabel: 'SKU Variations',
        displayLabel: 'PACKSHOTS'
    },
    {
        id: 4,
        title: 'Websites & Apps',
        anchorId: 'service-web-and-app-development',
        description: 'Full site rebuilds, Shopify stores, app design and the back end that runs them. Interactive product viewers when you need one.',
        price: 'Project basis',
        stat: '<2s',
        statLabel: 'Target Load Time',
        displayLabel: 'DEVELOPMENT'
    }
];

// Laptop services data
export const laptopServices = [
    {
        id: 1,
        title: 'Digital Infrastructure',
        anchorId: 'service-digital-infrastructure',
        description: 'Not just what\'s visible. The systems underneath: CMS architecture, asset pipelines, deployment, integrations. Built to scale when you do.',
        price: 'Project basis',
        displayLabel: 'INFRASTRUCTURE',
        displayContent: 'System: Optimized'
    },
    {
        id: 2,
        title: 'Creative Direction',
        anchorId: 'service-creative-direction',
        description: 'Don\'t have a brief? Good. Tell us what\'s not working. We\'ll figure out the rest, from visual concept to final execution.',
        price: 'Project basis',
        displayLabel: 'CREATIVE DIRECTION',
        displayContent: 'Concept → Execution'
    },
    {
        id: 3,
        title: 'Interactive Experiences',
        anchorId: 'service-interactive-product-experiences',
        description: 'Configurators, 3D viewers, and AR-ready assets. Let your customer explore the product before they buy it.',
        price: 'Project basis',
        displayLabel: 'INTERACTIVE',
        displayContent: 'Explore in 3D'
    },
    {
        id: 4,
        title: 'Brand Visual Systems',
        anchorId: 'service-brand-visual-systems',
        description: 'A consistent visual language across every format, product pages, ads, emails, and retail decks. Built once. Used everywhere.',
        price: 'Project basis',
        displayLabel: 'VISUAL SYSTEM',
        displayContent: 'Assets: Ready'
    }
];

// Navigation links
export const navLinks = [
    { label: 'Work', href: '#services' },
    {
        label: 'Services',
        href: '#services',
        dropdown: [
            {
                section: 'Visual',
                items: [
                    { label: '3D Product Rendering', href: '/3d-product-rendering' },
                    { label: 'Cannabis Packaging', href: '/cannabis-packaging-renders' },
                    { label: '3D Product Animation', href: '/3d-product-animation' },
                    { label: 'Packshot Sets', href: '#service-packshot-sets' },
                    { label: 'Creative Direction', href: '#service-creative-direction' },
                ]
            },
            {
                section: 'Digital',
                items: [
                    { label: 'Websites & Apps', href: '#service-web-and-app-development' },
                    { label: 'AI Consulting & Training', href: '#service-ai-consulting' },
                    { label: '3D Product Viewers', href: '/shopify-3d-product-viewer' },
                    { label: 'Rebrands', href: '#service-rebrands' },
                ]
            }
        ]
    },
    { label: 'About', href: '#faq' },
    // Arcade opens the slime game (Slime Pop Alchemy) directly; no dropdown.
    { label: 'Arcade', href: 'https://slimepopalchemy.vercel.app/' },
    { label: 'Contact', href: '/contact' }
];

// Footer links
export const footerLinks = {
    services: ['3D Rendering', 'Animation & Motion', 'Packshot Sets', 'Web Development', 'Digital Infrastructure', 'Creative Direction'],
    company: ['About', 'Work', 'Arcade', 'Contact'],
    resources: ['Case Studies', 'Process', 'FAQ'],
    locations: ['Remote-first']
};

// Model features
export const modelFeatures = [
    {
        title: 'No hand-offs',
        description: 'Creative and technical under one roof. We own the outcome from concept to delivery.',
        icon: 'link'
    },
    {
        title: 'Built to update',
        description: 'When you reformulate, rebrand, or launch a new SKU, files update, not shoots.',
        icon: 'refresh'
    },
    {
        title: 'DTC-native',
        description: 'We work exclusively with product brands. We know what the category demands.',
        icon: 'package'
    }
];
