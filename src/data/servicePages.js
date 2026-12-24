// The service pages: address, search title and description, the short facts and the questions. Plain data with no pictures in it, because
// scripts/prerender-plugin.js reads it at build time too. The pages themselves are in src/pages/services/.
// Prices, timelines and steps match what the home page already says (ServicesMenu.jsx and ServiceModal.jsx). Change them in both places.
export const servicePages = {
    rendering: {
        url: '/3d-product-rendering',
        file: '3d-product-rendering.html',
        name: '3D product rendering',
        title: '3D Product & Packaging Rendering Services | Jux Studio',
        description: 'Photoreal 3D product and packaging renders for beauty, supplement, cannabis and packaged goods brands. From $2,500, ready in 2 to 3 weeks.',
        serviceType: '3D product rendering',
        faqTitle: 'Before you send a file',
        faqLead: 'The questions brands ask us about renders and packshots.',
        close: 'Send us the product. We’ll tell you what it needs.',
        faq: [
            {
                question: 'How much does 3D product rendering cost?',
                answer: 'Ours starts at $2,500, with two full revision rounds included. Packshot sets start at $3,500. The number of products, the materials and how much of a scene we build around the product move the final price. The first call is free.',
            },
            {
                question: 'What do you need from us to start?',
                answer: 'A product file or a physical sample, your label artwork and your brand assets. For boxes and cartons, the dieline (the flat print template) is enough. If all you have is the product itself, ship it to us and we build the model from that.',
            },
            {
                question: 'Can you render packaging before it is printed?',
                answer: 'Yes. We put your print artwork on a 3D model of the pack, so you can sell, pitch or run preorders before the first unit arrives. If the final print changes, we update the artwork on the model and render again.',
            },
            {
                question: 'Can we use renders on Amazon?',
                answer: 'Renders are common in the extra image slots. The main image is stricter: Amazon asks for a photograph of the real product there. Check the current image rules before you swap your main picture.',
            },
            {
                question: 'What happens when the label or the formula changes?',
                answer: 'We keep your model on file. A new label or flavor is an update to that model, and the pictures made from it can be rendered again to match. A new size takes a little more work, since the shape changes.',
            },
            {
                question: 'Do you work with cannabis brands?',
                answer: 'Yes. Most of the pictures on this page are cannabis packaging. You never have to ship us product, and we can keep one model of a pack with a label for every state.',
            },
        ],
    },
    cannabis: {
        url: '/cannabis-packaging-renders',
        file: 'cannabis-packaging-renders.html',
        name: 'Cannabis packaging renders',
        title: 'Cannabis Packaging Renders & 3D Images | Jux Studio',
        description: '3D renders of cannabis packaging: vapes, carts, jars, pre-rolls and drinks. Matched sets for every strain, and no product to ship. From $2,500.',
        serviceType: 'Cannabis packaging 3D rendering',
        faqTitle: 'Before you send us a pack',
        faqLead: 'Shipping, strains, state labels and ads.',
        close: 'Show us one pack.',
        faq: [
            {
                question: 'Do we have to ship you cannabis?',
                answer: 'No. We work from print files, reference photos and empty packaging. If we need to see how your oil really looks, a few phone photos in daylight are enough.',
            },
            {
                question: 'How much does a full strain line cost?',
                answer: 'A single render starts at $2,500 and a matched packshot set starts at $3,500. The first pack shape takes most of the work. After that, another strain is new artwork on the same model, so the cost per picture drops as the line grows.',
            },
            {
                question: 'What happens when a state changes its label rules?',
                answer: 'Send us the new artwork. We swap it on the model and render the same pictures again, with the same angle and light. Nothing has to be reshot.',
            },
            {
                question: 'Can we run these pictures as ads?',
                answer: 'Check first. Meta does not take ads for THC products and Google allows cannabis ads only in narrow cases, and both change their rules. Menus, your own site, email, sales decks and in-store screens are safer places to plan for.',
            },
            {
                question: 'Do you check our pictures for compliance?',
                answer: 'We build to the limits you give us, and your compliance lead has the final say. Tell us your states early. Many restrict anything that could appeal to kids. California’s AB 2249, for example, targets cartoon and overly stylized fruit on vape and edible labels, with the new rules due in 2028.',
            },
            {
                question: 'Is this the same as a packaging mockup?',
                answer: 'No. A mockup puts your art on a stock pack, which is a fine way to check a design. A render is your actual pack, with your cap, your window and your foil, lit for the picture.',
            },
        ],
    },
    animation: {
        url: '/3d-product-animation',
        file: '3d-product-animation.html',
        name: '3D product animation',
        title: '3D Product & Packaging Animation Services | Jux Studio',
        description: '3D product and packaging animation for launches, product pages and paid social. Loops, flavor reveals and launch films from $4,500, ready in 2 to 4 weeks.',
        serviceType: '3D product animation',
        faqTitle: 'Before you book a film',
        faqLead: 'Cost, timing, sound and files.',
        close: 'Tell us the one thing people should remember.',
        faq: [
            {
                question: 'How much does 3D product animation cost?',
                answer: 'Ours starts at $4,500. Length matters less than people expect. What moves the price is how many separate shots there are, whether anything has to pour, splash or smoke, and whether we already have a 3D model of your product.',
            },
            {
                question: 'How long does a product animation take?',
                answer: 'Two to four weeks from the brief to final files. You approve the idea first, then a rough version that locks the timing, and only then do we light and render it.',
            },
            {
                question: 'Do we need a 3D model already?',
                answer: 'No. We can build one from a product file or a physical sample. If we have already made still renders for you, the animation starts from that same model and the first stage is shorter.',
            },
            {
                question: 'Can one animation work across every channel?',
                answer: 'Yes, if it is planned that way from the start. Tell us where it will run and we plan a framing for each shape, instead of cropping a wide film into a vertical one at the end.',
            },
            {
                question: 'Do you add sound?',
                answer: 'Sound design is optional. Most product page loops play on mute and so do many social ads, so we make sure the picture works in silence first.',
            },
            {
                question: 'What files do we get?',
                answer: 'MP4, WebM and GIF, sized for web, social and email. If you want a still for the video thumbnail or a matching ad, we can render it from the same scene.',
            },
        ],
    },
    viewer: {
        url: '/shopify-3d-product-viewer',
        file: 'shopify-3d-product-viewer.html',
        name: '3D product viewers',
        title: 'Custom 3D Product Viewers for Shopify | Jux Studio',
        description: 'Interactive 3D product viewers and configurators for Shopify and custom stores. We build the 3D model and the code. From $8,000, live in 3 to 5 weeks.',
        serviceType: 'Interactive 3D product viewer development',
        faqTitle: 'Before you add 3D to your store',
        faqLead: 'Shopify, speed, AR and what it costs.',
        close: 'Send us one product page. We’ll tell you if 3D belongs on it.',
        faq: [
            {
                question: 'How much does a 3D product viewer cost?',
                answer: 'Ours starts at $8,000, including the setup on your store. A viewer for one simple product usually lands close to that. A configurator with many parts, colors and pricing rules costs more, because every option has to be modeled, tested and tied to a real variant.',
            },
            {
                question: 'Does it work with Shopify?',
                answer: 'Yes. Shopify can show a 3D model in the product gallery on its own, and we can prepare the file for that. It cannot swap that model when a shopper picks another color, because variants only take a still image. For that you need an app or a custom viewer. We build the custom kind into your theme, with your own look and controls.',
            },
            {
                question: 'Why not use a Shopify app?',
                answer: 'If an app does what you need, use it. They are quick to set up and you pay by the month. A custom viewer makes sense when the app’s look does not match your store, when it loads more than your product needs, or when shoppers have to do something the app does not offer.',
            },
            {
                question: 'Will a 3D viewer slow down the product page?',
                answer: 'Not if it is built to wait. A still picture shows first, the 3D loads after the page has settled, and phones get a lighter model. That is how the phone at the top of this page works.',
            },
            {
                question: 'Can customers see the product in their own room?',
                answer: 'Yes, on most recent iPhones and Android phones. AR is an optional extra, and it makes the most sense for things people need to size up, such as furniture, decor and appliances.',
            },
            {
                question: 'Do we need to have a 3D model?',
                answer: 'No. We can build one from product files or a sample. If you have CAD or a model made for rendering, we rebuild it to run in a browser, since those files are usually far too heavy to load on a phone.',
            },
            {
                question: 'Will it raise our conversion rate?',
                answer: 'It can, but be careful with anyone who promises a number. It depends on the product and the traffic. We suggest starting with one product where shoppers ask a lot of questions, and comparing it with the page you have now.',
            },
        ],
    },
};
