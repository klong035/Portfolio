/**
 * =========================================================================
 * MINIMALIST PORTFOLIO SHEET CONNECTOR - FIXED & OPTIMIZED
 * =========================================================================
 */

const apiEndpoint = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRDOcNGJJ8KJBmva4bQLWAl5RbRievVkEZU7tENcxun1PByPHVRfZT8VqklWpDl-GjLyuyVyP819ler/pub?output=csv";

document.addEventListener("DOMContentLoaded", () => {
    const yearSpan = document.getElementById("current-year");
    if (yearSpan) yearSpan.textContent = new Date().getFullYear();

    // Hook up the close overlay button action
    const closeBtn = document.getElementById("close-detail-btn");
    if (closeBtn) {
        closeBtn.addEventListener("click", hideProjectDetail);
    }

    // Hook up the name card flip interaction
    const nameCard = document.getElementById("nameCard");
    if (nameCard) {
        const toggleFlip = () => {
            nameCard.classList.toggle("flipped");
        };
        nameCard.addEventListener("click", toggleFlip);
        nameCard.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleFlip();
            }
        });
    }

    fetchPortfolioData();
});

// Robust parser that handles long text blocks with internal commas and quotation marks safely
// A smart parser that completely ignores line breaks if they live inside a text cell
function parseSafeCSV(csvText) {
    const dataRows = [];
    let currentCell = '';
    let rowCells = [];
    let insideQuote = false;

    // Loop through every single character in the entire spreadsheet string
    for (let i = 0; i < csvText.length; i++) {
        const char = csvText[i];
        const nextChar = csvText[i + 1];

        if (char === '"') {
            // Handle escaped double quotes inside a quoted field (e.g., "")
            if (insideQuote && nextChar === '"') {
                currentCell += '"';
                i++; // Skip the next quote character
            } else {
                insideQuote = !insideQuote; // Toggle quote state
            }
        } else if (char === ',' && !insideQuote) {
            // Found a cell separator
            rowCells.push(currentCell.trim());
            currentCell = '';
        } else if ((char === '\n' || char === '\r') && !insideQuote) {
            // Found a real row separator (only when NOT inside a quote!)
            if (char === '\r' && nextChar === '\n') i++; // Handle Windows style line endings
            
            rowCells.push(currentCell.trim());
            currentCell = '';
            
            if (rowCells.length > 0 && rowCells[0] !== '') {
                dataRows.push(rowCells);
            }
            rowCells = [];
        } else {
            // Regular text character
            currentCell += char;
        }
    }
    
    // Catch the final cell if the file doesn't end with a trailing newline
    if (currentCell.trim() || rowCells.length > 0) {
        rowCells.push(currentCell.trim());
        dataRows.push(rowCells);
    }

    if (dataRows.length < 2) return [];

    // Map the array blocks back to header keys dynamically
    const headers = dataRows[0].map(h => h.toLowerCase().replace(/^["']|["']$/g, '').trim());
    const formattedProjects = [];

    for (let i = 1; i < dataRows.length; i++) {
        const cells = dataRows[i];
        const item = {};
        headers.forEach((header, index) => {
            let val = cells[index] !== undefined ? cells[index] : '';
            item[header] = val.replace(/^["']|["']$/g, ''); // Trim residual quotes
        });
        formattedProjects.push(item);
    }

    return formattedProjects;
}
// Automatically formats standard Google Drive links into direct, high-quality image paths
// function cleanDriveUrl(url) {
//     if (!url) return '';
//     const cleanStr = url.trim().replace(/^["']|["']$/g, '');
//     if (cleanStr.includes('drive.google.com')) {
//         const match = cleanStr.match(/\/d\/([^/]+)/);
//         if (match && match[1]) {
//             return `https://drive.google.com/uc?export=view&id=${match[1]}`;
//         }
//     }
//     return cleanStr;
// }
// Automatically formats Google Drive links OR safely returns clean local asset paths
function cleanDriveUrl(url) {
    if (!url) return '';
    const cleanStr = url.trim().replace(/^["']|["']$/g, '');
    
    // If it's a local folder path, return it exactly as it is
    if (!cleanStr.includes('http://') && !cleanStr.includes('https://')) {
        return cleanStr; 
    }
    
    // If it's a Google Drive link, apply the conversion
    if (cleanStr.includes('drive.google.com')) {
        const match = cleanStr.match(/\/d\/([^/]+)/);
        if (match && match[1]) {
            return `https://drive.google.com/uc?export=view&id=${match[1]}`;
        }
    }
    return cleanStr;
}

// Automatically formats plain text from the spreadsheet into styled HTML:
// 1. Converts key phrases like "What is it:", "What it is:", and "The Inspiration & Interaction:" to bold.
// 2. Safely maps newlines to <br> and <p> paragraph structures.
// 3. Leaves the text completely untouched if it already contains HTML tags.
function formatAccordionText(text) {
    if (!text) return '';
    
    // If the text already contains HTML tags (like <p>, <h4>, <b>, etc.), leave it untouched
    if (/<[a-z][\s\S]*>/i.test(text)) {
        return text;
    }

    // Process plain text:
    // 1. Standardize line endings and trim
    let cleanText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();

    // 2. Bold key phrases like "What is it:", "What it is:", "The Inspiration & Interaction:"
    // Supports question marks, colons, case-insensitivity, and minor spacing variations.
    cleanText = cleanText.replace(/What\s+i(s\s+it|t\s+is)\s*[:?]/gi, (match) => `<b>${match}</b>`);
    cleanText = cleanText.replace(/The\s+Inspiration\s+&\s+Interaction\s*[:?]?/gi, (match) => `<b>${match}</b>`);

    // 3. Split by double newlines to form paragraphs
    const paragraphs = cleanText.split(/\n\s*\n/);
    
    // 4. Map paragraphs to <p> tags and convert single newlines to <br>
    const htmlParagraphs = paragraphs.map(p => {
        const paragraphContent = p.trim().replace(/\n/g, '<br>');
        return paragraphContent ? `<p>${paragraphContent}</p>` : '';
    });

    return htmlParagraphs.filter(p => p !== '').join('');
}

// Safely formats rich text descriptions, allowing HTML tags (like <a>) and Google Sheets =HYPERLINK formulas,
// while converting newlines to paragraphs and line breaks.
function formatDescriptionText(text) {
    if (!text) return '';

    // 1. Automatically convert Google Sheets =HYPERLINK("URL", "Text") to HTML anchor tags
    let cleanText = text.replace(/=HYPERLINK\(\s*["'](.*?)["']\s*,\s*["'](.*?)["']\s*\)/gi, '<a href="$1" target="_blank" rel="noopener noreferrer">$2</a>');

    // 2. Process line endings and trim
    cleanText = cleanText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();

    // 3. Split by double newlines to form paragraphs
    const paragraphs = cleanText.split(/\n\s*\n/);
    
    // 4. Map paragraphs to <p> tags and convert single newlines to <br>
    const htmlParagraphs = paragraphs.map(p => {
        const paragraphContent = p.trim().replace(/\n/g, '<br>');
        return paragraphContent ? `<p>${paragraphContent}</p>` : '';
    });

    return htmlParagraphs.filter(p => p !== '').join('');
}

async function fetchPortfolioData() {
    const featuredContainer = document.getElementById("featured-section");
    const gridContainer = document.getElementById("projects-grid");

    try {
        const response = await fetch(apiEndpoint);
        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);

        const textData = await response.text();
        const projects = parseSafeCSV(textData);

        if (!projects || projects.length === 0) throw new Error("No data found.");

        renderPortfolio(projects);
    } catch (error) {
        console.error("Spreadsheet connection error:", error);
        featuredContainer.innerHTML = `<p style="color: #e65100;">Notice: Configuration adjustment active. Check headers.</p>`;
    }
}

function renderPortfolio(projects) {
    const featuredContainer = document.getElementById("featured-section");
    const gridContainer = document.getElementById("projects-grid");

    featuredContainer.innerHTML = "";
    gridContainer.innerHTML = "";

    // Identify Hero vs Grid items
    let featuredProject = projects.find(p => String(p.featured).toLowerCase() === 'true');
    if (!featuredProject && projects.length > 0) featuredProject = projects[0];

    const gridProjects = projects.filter(p => p !== featuredProject);

    // 1. Render Featured Project
    if (featuredProject) {
        const featuredCard = document.createElement("div");
        featuredCard.className = "featured-content";
        featuredCard.style.cursor = "pointer";
        featuredCard.innerHTML = `
            <div class="featured-text">
                <h1 class="featured-title">${escapeHTML(featuredProject.title)}</h1>
                <span class="featured-year">${escapeHTML(featuredProject.year)}</span>
            </div>
            <div class="featured-image-wrapper">
                <img src="${cleanDriveUrl(featuredProject.imageurl)}" alt="${escapeHTML(featuredProject.title)}" onerror="this.src='https://placehold.co/800x500?text=Image+Loading...'">
            </div>
        `;
        featuredCard.addEventListener("click", () => showProjectDetail(featuredProject));
        featuredContainer.appendChild(featuredCard);
    }

    // 2. Render Remaining Project Grid (ONLY Title shown here)
    if (gridProjects.length > 0) {
        gridProjects.forEach(project => {
            const card = document.createElement("div");
            card.className = "project-card";
            card.style.cursor = "pointer";
            card.innerHTML = `
                <div class="card-image-wrapper">
                    <img src="${cleanDriveUrl(project.imageurl)}" alt="${escapeHTML(project.title)}" onerror="this.src='https://placehold.co/600x400?text=Image+Loading...'">
                </div>
                <h3 class="project-title">${escapeHTML(project.title)}</h3>
            `;
            card.addEventListener("click", () => showProjectDetail(project));
            gridContainer.appendChild(card);
        });
    }
}

// Map project names to their respective YouTube iframe embed codes
const projectVideos = {
    "objects-for-the-moment": `<iframe width="560" height="315" src="https://www.youtube.com/embed/t_RDNNnya2o?si=15I4IpbqZ3yVI6hV" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`,
    "embrace-the-itch": `<iframe width="560" height="315" src="https://www.youtube.com/embed/CJe5M-rvag4?si=igEuUmJHBilLkTKx" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`,
    "calm-in-chaos": `<iframe width="560" height="315" src="https://www.youtube.com/embed/OKXZfre2vfg?si=rgHGCM7_NthoURhF" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`
};

// Fallback project data for advanced dynamic content columns when not present in the Google Sheet
const fallbackProjectData = {
    "objects-for-the-moment": {
        coretext: `
            <p><b>01 / The Concept</b><br>
            Objects for the Moment is an exploration of translating ancient spiritual rituals into the tactile language of contemporary interaction design. By leveraging physical computing, the project reimagines handheld instruments as modern-day sensory interfaces. Each device is crafted to evoke mindfulness, channeling the meditative focus of traditional practice into intuitive, physical gestures.</p>
            <p><b>02 / Interaction & Form</b><br>
            The devices respond to touch, rotation, and proximity, turning simple interactions into moments of pause and contemplation. Made from tactile materials including wood, brass, and matte resin, they feel substantial in the hand, bridging the gap between digital interactivity and grounding physical presence.</p>
        `,
        section1title: "Device 01: Sensory Interface & Prototyping",
        section1text: `
            <h4>What is it?</h4>
            <p>An interactive sensory instrument built using custom microcontrollers, capacitive touch sensors, and fine-grain maple wood. It translates continuous tactile contact into subtle, ambient pitch modulations.</p>
            <h4>The inspiration & interaction</h4>
            <p>Inspired by traditional Japanese singing bowls, the device encourages slow, circular hand gestures. As the user caresses the polished wooden surface, the unseen capacitive sensors detect speed and contact surface area to modulate a soothing digital drone.</p>
        `,
        section1image: "images/objects-for-the-moment/accordion-device1.png",
        section2title: "Device 02: Rotation & Acoustic Resonance",
        section2text: `
            <h4>What is it?</h4>
            <p>A handheld acoustic instrument designed to echo low-frequency harmonics. It leverages a high-precision rotary encoder to map physical rotations into physical striking motions.</p>
            <h4>The inspiration & interaction</h4>
            <p>Inspired by Tibetan prayer wheels, the interaction asks the user to gently spin the cylinder. Micro-movements trigger tiny brass hammers inside the chamber to strike resonant rods, producing physical chime sequences that promote focused breathing.</p>
        `,
        section2image: "images/objects-for-the-moment/accordion-device2.png",
        section3title: "Device 03: Tactile Basalt Pulse",
        section3text: `
            <h4>What is it?</h4>
            <p>A bio-feedback device integrating an optical photoplethysmogram (PPG) pulse sensor encased inside a smooth, hand-carved basalt rock. It connects internal physiological rhythms with external physical feedback.</p>
            <h4>The inspiration & interaction</h4>
            <p>Inspired by the grounding weight of warm therapy stones. When a user rests their thumb on the basalt sensor, the device measures their heart rate and drives a heavy, silent haptic motor that vibrates in perfect sync, slowly pacing down to guide their heart rate into a calm state.</p>
        `,
        section3image: "images/objects-for-the-moment/accordion-device3.png"
    }
};

// Handles the multi-page details layout transition
function showProjectDetail(project) {
    const overlay = document.getElementById("project-detail-overlay");
    const content = document.getElementById("detail-content");

    const slug = project.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    
    // Parse dynamic carousel images from the Google Sheet column 'carouselimages' (case-insensitive parsed header)
    let images = [];
    if (project.carouselimages && project.carouselimages.trim()) {
        images = project.carouselimages.split(',')
            .map(img => img.trim())
            .filter(img => img !== '')
            .map(img => cleanDriveUrl(img));
    }

    // Fallback: If empty or only 1 image in the carousel list, safely fall back to the main imageurl
    if (images.length <= 1) {
        images = project.imageurl ? [cleanDriveUrl(project.imageurl)] : [];
    }

    const videoEmbed = projectVideos[slug] || '';

    // Generate carousel HTML
    let carouselHTML = '';
    if (images.length > 1) {
        carouselHTML = `
            <div class="carousel-container">
                <div class="carousel-slides">
                    ${images.map((imgSrc, index) => `
                        <div class="carousel-slide ${index === 0 ? 'active' : ''}">
                            <img src="${encodeURI(imgSrc)}" alt="${escapeHTML(project.title)} - Slide ${index + 1}" onerror="this.src='https://placehold.co/800x600?text=Visual+Unavailable'">
                        </div>
                    `).join('')}
                </div>
                <button class="carousel-btn carousel-btn-prev" aria-label="Previous Slide">&larr;</button>
                <button class="carousel-btn carousel-btn-next" aria-label="Next Slide">&rarr;</button>
                <div class="carousel-indicators">
                    ${images.map((_, index) => `
                        <button class="carousel-indicator-dot ${index === 0 ? 'active' : ''}" data-slide="${index}" aria-label="Go to slide ${index + 1}"></button>
                    `).join('')}
                </div>
            </div>
        `;
    } else {
        carouselHTML = `
            <div class="detail-image-single">
                <img src="${encodeURI(images[0])}" alt="${escapeHTML(project.title)}" onerror="this.src='https://placehold.co/800x600?text=Visual+Unavailable'">
            </div>
        `;
    }

    // Video Section
    let videoHTML = '';
    if (videoEmbed) {
        const videoCreditHTML = slug === 'objects-for-the-moment' 
            ? '<div class="credit-text">Video credit: Hoe Jian Wei</div>' 
            : '';
        videoHTML = `
            <div class="detail-video-section">
                <h3 class="detail-video-title">Project Video</h3>
                <div class="detail-video-wrapper">
                    ${videoEmbed}
                </div>
                ${videoCreditHTML}
            </div>
        `;
    }

    // Resolve advanced dynamic data columns with robust fallbacks
    const localFallback = fallbackProjectData[slug] || {};
    const coreTextVal = project.coretext || localFallback.coretext || '';
    
    const section1TitleVal = project.section1title || localFallback.section1title || '';
    const section1TextVal = project.section1text || localFallback.section1text || '';
    const section1ImageVal = project.section1image || localFallback.section1image || '';

    const section2TitleVal = project.section2title || localFallback.section2title || '';
    const section2TextVal = project.section2text || localFallback.section2text || '';
    const section2ImageVal = project.section2image || localFallback.section2image || '';

    const section3TitleVal = project.section3title || localFallback.section3title || '';
    const section3TextVal = project.section3text || localFallback.section3text || '';
    const section3ImageVal = project.section3image || localFallback.section3image || '';

    // Render Narrative section (renders raw HTML for tags like <b>)
    let narrativeHTML = '';
    if (coreTextVal && coreTextVal.trim()) {
        narrativeHTML = `
            <div class="detail-narrative-section">
                <div class="narrative-columns">
                    ${coreTextVal}
                </div>
            </div>
        `;
    }

    // Render Accordion dropdown system conditionally
    let accordionHTML = '';
    const activeSections = [
        { title: section1TitleVal, text: section1TextVal, image: section1ImageVal },
        { title: section2TitleVal, text: section2TextVal, image: section2ImageVal },
        { title: section3TitleVal, text: section3TextVal, image: section3ImageVal }
    ].filter(sec => (sec.title && sec.title.trim()) || (sec.text && sec.text.trim()) || (sec.image && sec.image.trim()));

    if (activeSections.length > 0) {
        accordionHTML = `
            <div class="detail-accordion-section">
                ${activeSections.map((sec, idx) => `
                    <div class="accordion-item">
                        <button class="accordion-header" aria-expanded="false">
                            <span class="accordion-title">${escapeHTML(sec.title || `More Details ${idx + 1}`)}</span>
                            <span class="accordion-icon">+</span>
                        </button>
                        <div class="accordion-content-wrapper">
                            <div class="accordion-inner-content">
                                ${sec.image ? `
                                    <div class="accordion-image-wrapper">
                                        <img src="${cleanDriveUrl(sec.image)}" alt="${escapeHTML(sec.title || 'Section Image')}" onerror="this.src='https://placehold.co/800x500?text=Image+Unavailable'">
                                    </div>
                                ` : ''}
                                ${sec.text ? `<div class="accordion-text">${formatAccordionText(sec.text)}</div>` : ''}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Resolve layout type
    const layoutType = (project.layouttype || 'accordion').toLowerCase().trim();

    // Resolve dynamic metadata with strict hydration guards
    const institutionVal = project.institution || '';
    const collaboratorVal = project.collaborator || project.collaborators || '';
    const collaboratorLinkVal = project.collaboratorlink || '';

    let collaboratorHTML = '';
    if (collaboratorVal && collaboratorVal.trim()) {
        if (collaboratorLinkVal && collaboratorLinkVal.trim()) {
            collaboratorHTML = `<p class="detail-metadata detail-collaborator">In Collaboration with <a href="${escapeHTML(collaboratorLinkVal)}" target="_blank" rel="noopener noreferrer">${escapeHTML(collaboratorVal)}</a></p>`;
        } else {
            collaboratorHTML = `<p class="detail-metadata detail-collaborator">In Collaboration with ${escapeHTML(collaboratorVal)}</p>`;
        }
    }

    let institutionHTML = '';
    if (institutionVal && institutionVal.trim()) {
        institutionHTML = `<p class="detail-metadata detail-institution">${escapeHTML(institutionVal)}</p>`;
    }

    // Parse Option B: Learn More columns dynamically
    const learnMoreTextVal = project.learnmoretext || '';
    const learnMoreUrlVal = project.learnmoreurl || '';

    let learnMoreHTML = '';
    if (learnMoreTextVal && learnMoreTextVal.trim() && learnMoreUrlVal && learnMoreUrlVal.trim()) {
        let formattedText = escapeHTML(learnMoreTextVal.trim());
        // Bracket parser: turn [word] into an underlined anchor tag
        if (formattedText.includes('[') && formattedText.includes(']')) {
            formattedText = formattedText.replace(/\[(.*?)\]/g, `<a href="${escapeHTML(learnMoreUrlVal.trim())}" target="_blank" class="detail-learn-more-link">$1</a>`);
        } else {
            // Fallback: wrap the entire sentence if no brackets are specified
            formattedText = `<a href="${escapeHTML(learnMoreUrlVal.trim())}" target="_blank" class="detail-learn-more-link">${formattedText}</a>`;
        }
        learnMoreHTML = `
            <div class="detail-learn-more">
                <p class="detail-learn-more-paragraph">${formattedText}</p>
            </div>
        `;
    }

    // Linear Layout HTML generation
    let linearHTML = '';
    if (layoutType === 'linear') {
        linearHTML += '<div class="linear-layout-container">';
        for (let i = 1; i <= 5; i++) {
            const imgCell = project[`image${i}(linear)`] || project[`image${i}`];
            const textCell = project[`image${i}text(linear)`] || project[`image${i}text`];
            
            if (imgCell && imgCell.trim()) {
                const imgSrc = cleanDriveUrl(imgCell);
                if (i === 1) {
                    // Section 1 is a 2-column split (Image on Left, Text on Right)
                    linearHTML += `
                        <div class="linear-block split-block">
                            <div class="linear-image-col">
                                <img src="${encodeURI(imgSrc)}" alt="Case Study Image ${i}" onerror="this.src='https://placehold.co/800x600?text=Image+Unavailable'">
                            </div>
                            <div class="linear-text-col">
                                ${textCell ? formatAccordionText(textCell) : ''}
                            </div>
                        </div>
                    `;
                } else {
                    // Sections 2, 3, 4, 5 are Full-Width blocks (Text on Top, Image below)
                    linearHTML += `
                        <div class="linear-block full-width-block">
                            ${textCell && textCell.trim() ? `
                                <div class="linear-full-text">
                                    ${formatAccordionText(textCell)}
                                </div>
                            ` : ''}
                            <div class="linear-full-image">
                                <img src="${encodeURI(imgSrc)}" alt="Case Study Image ${i}" onerror="this.src='https://placehold.co/1200x800?text=Image+Unavailable'">
                            </div>
                        </div>
                    `;
                }
            }
        }
        linearHTML += '</div>';
    }

    if (layoutType === 'linear') {
        content.innerHTML = `
            <div class="detail-grid layout-linear">
                <div class="detail-text">
                    <div class="detail-left-col">
                        <h1 class="detail-title">${escapeHTML(project.title)}</h1>
                        <span class="detail-year">${escapeHTML(project.year)}</span>
                        ${collaboratorHTML}
                        ${institutionHTML}
                        ${project.link && project.link !== '#' ? `<a href="${escapeHTML(project.link)}" target="_blank" class="detail-project-link">Launch Project ↗</a>` : ''}
                        ${project.imageurl ? `
                            <div class="detail-left-image">
                                <img src="${cleanDriveUrl(project.imageurl).replace('hero.png', 'hero02.png')}" alt="${escapeHTML(project.title)}" onerror="this.src='https://placehold.co/400x400?text=Poster+Unavailable'">
                            </div>
                        ` : ''}
                    </div>
                    <div class="detail-description">${formatDescriptionText(project.description)}</div>
                </div>
                ${videoHTML}
                ${narrativeHTML}
                ${linearHTML}
                ${learnMoreHTML}
            </div>
        `;
    } else {
        // Stacked Layout (Default: Accordion & Carousel layouts)
        // Carousel follows itch-layout.png, Accordion follows object-layout.png
        content.innerHTML = `
            <div class="detail-grid layout-stacked">
                <div class="detail-text">
                    <div class="detail-left-col">
                        <h1 class="detail-title">${escapeHTML(project.title)}</h1>
                        <span class="detail-year">${escapeHTML(project.year)}</span>
                        ${collaboratorHTML}
                        ${institutionHTML}
                        ${project.link && project.link !== '#' ? `<a href="${escapeHTML(project.link)}" target="_blank" class="detail-project-link">Launch Project ↗</a>` : ''}
                    </div>
                    <div class="detail-description">${formatDescriptionText(project.description)}</div>
                </div>
                <div class="detail-image-wrapper">
                    ${carouselHTML}
                    ${slug === 'objects-for-the-moment' ? '<div class="credit-text">Image credit: Hoe Jian Wei</div>' : ''}
                </div>
                ${videoHTML}
                ${narrativeHTML}
                ${accordionHTML}
                ${learnMoreHTML}
            </div>
        `;
    }

    overlay.classList.add("active");
    document.body.style.overflow = "hidden"; // Prevent background tracking movement

    // Attach event listeners for the carousel if there are multiple images
    if (images.length > 1) {
        let currentSlide = 0;
        const slides = content.querySelectorAll('.carousel-slide');
        const dots = content.querySelectorAll('.carousel-indicator-dot');
        const prevBtn = content.querySelector('.carousel-btn-prev');
        const nextBtn = content.querySelector('.carousel-btn-next');

        const updateCarousel = (newIndex) => {
            slides[currentSlide].classList.remove('active');
            dots[currentSlide].classList.remove('active');
            currentSlide = (newIndex + slides.length) % slides.length;
            slides[currentSlide].classList.add('active');
            dots[currentSlide].classList.add('active');
        };

        prevBtn.addEventListener('click', () => updateCarousel(currentSlide - 1));
        nextBtn.addEventListener('click', () => updateCarousel(currentSlide + 1));

        dots.forEach(dot => {
            dot.addEventListener('click', () => {
                const targetSlide = parseInt(dot.getAttribute('data-slide'), 10);
                updateCarousel(targetSlide);
            });
        });
    }

    // Attach event listeners for accordion toggle interactions dynamically
    const accordionItems = content.querySelectorAll('.accordion-item');
    accordionItems.forEach(item => {
        const header = item.querySelector('.accordion-header');
        const wrapper = item.querySelector('.accordion-content-wrapper');
        const icon = item.querySelector('.accordion-icon');

        if (header && wrapper && icon) {
            header.addEventListener('click', () => {
                const isActive = item.classList.contains('active');
                if (isActive) {
                    item.classList.remove('active');
                    header.setAttribute('aria-expanded', 'false');
                    wrapper.style.maxHeight = '0px';
                    icon.textContent = '+';
                } else {
                    item.classList.add('active');
                    header.setAttribute('aria-expanded', 'true');
                    wrapper.style.maxHeight = wrapper.scrollHeight + 'px';
                    icon.textContent = '−';
                }
            });
        }
    });
}

function hideProjectDetail() {
    const overlay = document.getElementById("project-detail-overlay");
    overlay.classList.remove("active");
    document.body.style.overflow = "auto";
}

function escapeHTML(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
