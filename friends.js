/**
 * =========================================================================
 * FRIENDS INTERACTIVE PHYSICS PLAYGROUND
 * =========================================================================
 * Custom 2D Elastic Collision Engine for DOM elements representing friends' sites.
 */

const friendsData = [
    { name: "R",  url: "https://readymag.website/u1066126709/rykielgoh/" },
    { name: "T", url: "https://trinitysagewong.neocities.org/" },
    { name: "W", url: "https://weiqinn.com/" },
    { name: "J", url: "https://www.jianwei.art/" },
    { name: "A", url: "https://antony.cool/" },
    { name: "J", url: "https://cheahyujet.wixsite.com/jetfolio" },
    { name: "K", url: "https://keshoots.com/" },
    { name: "L", url: "https://lianglingt.com/" },
    { name: "L", url: "https://lingying.myportfolio.com/?utm_source=ig&utm_medium=social&utm_content=link_in_bio&fbclid=PAZnRzaATZWAFwZG9mAmV4dG4DYWVtAjExAHNydGMGYXBwX2lkDzEyNDAyNDU3NDI4NzQxNAABp2wlir-S4BirvVWCpgZiN4qXtXYYQvN2SmYvYfqp0NZrJDrTvsBzebajS-Hs_aem_Co_zVTRSGOuOZPS_ZNBFaA" },
    { name: "W", url: "https://wardahahmad.wixsite.com/portfolio" },
    { name: "S", url: "https://www.shahmaxart.com/" }
];

// Curated list of cute, premium animal emojis for individual distinct presence
const animalPool = [
    "🦊", "🐼", "🐨", "🐯", "🦁", "🐸", "🐵", "🐧", 
    "🐙", "🦄", "🐱", "🐶", "🐰", "🐝", "🦉", "🦋", 
    "🦕", "🦦", "🦥", "🦔", "🐿️", "🐢", "🦜", "🐬"
];

// Shuffle helper (Fisher-Yates) to ensure unique emoji selection
function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

document.addEventListener("DOMContentLoaded", () => {
    const playground = document.getElementById("playground");
    if (!playground) return;

    let width = playground.clientWidth;
    let height = playground.clientHeight;
    const balls = [];
    const shuffledEmojis = shuffleArray(animalPool);

    // Track active boundaries
    function updateDimensions() {
        width = playground.clientWidth;
        height = playground.clientHeight;
    }

    window.addEventListener("resize", () => {
        updateDimensions();
        // Prevent balls from being pushed permanently out of bounds during shrink resize
        balls.forEach(ball => {
            if (ball.x + ball.radius > width) ball.x = width - ball.radius;
            if (ball.x - ball.radius < 0) ball.x = ball.radius;
            if (ball.y + ball.radius > height) ball.y = height - ball.radius;
            if (ball.y - ball.radius < 0) ball.y = ball.radius;
        });
    });

    // Create an interactive emoji ball for each friend
    friendsData.forEach((friend, idx) => {
        // Assign a unique animal emoji
        const emoji = shuffledEmojis[idx % shuffledEmojis.length];

        // Compact, elegant varied radii so each emoji feels unified and tasteful (30px to 46px)
        const radius = 30 + (idx % 3) * 6 + Math.random() * 3;
        
        // Random starting coordinates inside playground (full window)
        const x = radius + Math.random() * (width - radius * 2);
        const y = radius + Math.random() * (height - radius * 2);

        // Gentle, smooth starting speeds (between -1.5 and 1.5 pixels per frame)
        const vx = (Math.random() - 0.5) * 2.5;
        const vy = (Math.random() - 0.5) * 2.5;

        // Render DOM anchor tag
        const element = document.createElement("a");
        element.className = "friend-ball";
        element.href = friend.url;
        element.target = "_blank";
        element.rel = "noopener noreferrer";
        element.style.width = `${radius * 2}px`;
        element.style.height = `${radius * 2}px`;

        // Interactive content inside the ball (emoji + details tooltip)
        element.innerHTML = `
            <div class="friend-emoji" style="font-size: ${radius * 1.15}px; line-height: 1;">${emoji}</div>
            <div class="friend-info">
                <div class="friend-name">${friend.name}</div>
                ${friend.role ? `<div class="friend-role">${friend.role}</div>` : ''}
            </div>
        `;

        playground.appendChild(element);

        const ball = {
            x,
            y,
            vx: vx === 0 ? 1 : vx, // Prevent perfectly static balls
            vy: vy === 0 ? 1 : vy,
            radius,
            mass: radius, // Mass is directly proportional to size for authentic-feeling impact
            element,
            isHovered: false
        };

        // Connect hover listeners
        element.addEventListener("mouseenter", () => ball.isHovered = true);
        element.addEventListener("mouseleave", () => ball.isHovered = false);
        element.addEventListener("focus", () => ball.isHovered = true);
        element.addEventListener("blur", () => ball.isHovered = false);

        balls.push(ball);
    });

    // Main 2D Elastic Physics Frame loop
    function update() {
        // 1. Move and update bounds
        balls.forEach(ball => {
            if (!ball.isHovered) {
                ball.x += ball.vx;
                ball.y += ball.vy;

                // Bounce off left / right walls
                if (ball.x - ball.radius < 0) {
                    ball.x = ball.radius;
                    ball.vx = Math.abs(ball.vx);
                } else if (ball.x + ball.radius > width) {
                    ball.x = width - ball.radius;
                    ball.vx = -Math.abs(ball.vx);
                }

                // Bounce off top / bottom walls
                if (ball.y - ball.radius < 0) {
                    ball.y = ball.radius;
                    ball.vy = Math.abs(ball.vy);
                } else if (ball.y + ball.radius > height) {
                    ball.y = height - ball.radius;
                    ball.vy = -Math.abs(ball.vy);
                }
            }
        });

        // 2. Resolve Ball-to-Ball Elastic Collisions
        for (let i = 0; i < balls.length; i++) {
            for (let j = i + 1; j < balls.length; j++) {
                const b1 = balls[i];
                const b2 = balls[j];

                const dx = b2.x - b1.x;
                const dy = b2.y - b1.y;
                const dist = Math.hypot(dx, dy);
                const minDist = b1.radius + b2.radius;

                if (dist < minDist) {
                    // Resolve overlap (prevent gluing/sticky states)
                    const overlap = minDist - dist;
                    const nx = dx / (dist || 1);
                    const ny = dy / (dist || 1);

                    // Move them apart slightly, proportional to mass/size
                    const totalMass = b1.mass + b2.mass;
                    const separationX = nx * overlap;
                    const separationY = ny * overlap;

                    if (!b1.isHovered) {
                        b1.x -= separationX * (b2.mass / totalMass);
                        b1.y -= separationY * (b2.mass / totalMass);
                    }
                    if (!b2.isHovered) {
                        b2.x += separationX * (b1.mass / totalMass);
                        b2.y += separationY * (b1.mass / totalMass);
                    }

                    // Perform elastic momentum exchange
                    // Relative velocity vector
                    const rvx = b1.vx - b2.vx;
                    const rvy = b1.vy - b2.vy;

                    // Dot product of relative velocity and collision normal
                    const velAlongNormal = rvx * nx + rvy * ny;

                    // Only resolve if velocities are moving towards each other
                    if (velAlongNormal > 0) {
                        // Restitution (elasticity) coefficient (1.0 = fully elastic)
                        const restitution = 0.95; 
                        const impulseScalar = (1 + restitution) * velAlongNormal / (1 / b1.mass + 1 / b2.mass);

                        // Apply impulse to each ball
                        if (!b1.isHovered) {
                            b1.vx -= (impulseScalar / b1.mass) * nx;
                            b1.vy -= (impulseScalar / b1.mass) * ny;
                        }
                        if (!b2.isHovered) {
                            b2.vx += (impulseScalar / b2.mass) * nx;
                            b2.vy += (impulseScalar / b2.mass) * ny;
                        }
                    }
                }
            }
        }

        // 3. Render and sync locations to DOM elements
        balls.forEach(ball => {
            ball.element.style.transform = `translate3d(${ball.x - ball.radius}px, ${ball.y - ball.radius}px, 0)`;
        });

        requestAnimationFrame(update);
    }

    // Start physics loop
    updateDimensions();
    update();
});
