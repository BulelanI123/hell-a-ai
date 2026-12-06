const chatArea = document.getElementById("chatArea");
const messages = document.getElementById("messages");
const welcomeScreen = document.getElementById("welcomeScreen");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const clearBtn = document.getElementById("clearBtn");
const newChatBtn = document.getElementById("newChatBtn");

let conversation = [];
let isProcessing = false;

/* ----------------------------------
   BACKEND CONNECTION CHECK
---------------------------------- */

async function checkServer() {
    try {
        const response = await fetch("/api/health");

        if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
        }

        const data = await response.json();
        console.log("Boblue backend:", data.status);
    } catch (error) {
        console.error("Boblue backend connection failed:", error);
    }
}

checkServer();

/* ----------------------------------
   SPACE STARFIELD ANIMATION
---------------------------------- */

const canvas = document.getElementById("starfield");
const ctx = canvas.getContext("2d");

const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

let stars = [];
let shootingStars = [];
let animationFrame;
let canvasWidth = 0;
let canvasHeight = 0;

function createStars() {
    const starCount = Math.min(
        220,
        Math.floor((canvasWidth * canvasHeight) / 6500)
    );

    stars = [];

    for (let i = 0; i < starCount; i++) {
        stars.push({
            x: Math.random() * canvasWidth,
            y: Math.random() * canvasHeight,
            radius: Math.random() * 1.4 + 0.2,
            alpha: Math.random() * 0.65 + 0.2,
            twinkleSpeed: Math.random() * 0.018 + 0.003,
            direction: Math.random() > 0.5 ? 1 : -1
        });
    }
}

function resizeCanvas() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;

    canvas.width = canvasWidth * pixelRatio;
    canvas.height = canvasHeight * pixelRatio;

    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    createStars();
    drawStars();
}

function drawStars() {
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    stars.forEach(star => {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);

        ctx.fillStyle = `rgba(185, 222, 255, ${star.alpha})`;
        ctx.fill();

        if (!prefersReducedMotion) {
            star.alpha += star.twinkleSpeed * star.direction;

            if (star.alpha > 0.9 || star.alpha < 0.15) {
                star.direction *= -1;
            }
        }
    });

    shootingStars.forEach((shootingStar, index) => {
        const gradient = ctx.createLinearGradient(
            shootingStar.x,
            shootingStar.y,
            shootingStar.x - shootingStar.length,
            shootingStar.y + shootingStar.length
        );

        gradient.addColorStop(0, "rgba(190, 232, 255, 0.9)");
        gradient.addColorStop(1, "rgba(80, 160, 255, 0)");

        ctx.beginPath();
        ctx.moveTo(shootingStar.x, shootingStar.y);
        ctx.lineTo(
            shootingStar.x - shootingStar.length,
            shootingStar.y + shootingStar.length
        );

        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        shootingStar.x += shootingStar.speed;
        shootingStar.y -= shootingStar.speed * 0.55;
        shootingStar.life--;

        if (shootingStar.life <= 0) {
            shootingStars.splice(index, 1);
        }
    });
}

function createShootingStar() {
    if (prefersReducedMotion || document.hidden) return;

    if (Math.random() < 0.012 && shootingStars.length < 2) {
        shootingStars.push({
            x: Math.random() * canvasWidth,
            y: Math.random() * canvasHeight * 0.6,
            length: Math.random() * 75 + 35,
            speed: Math.random() * 5 + 3,
            life: 35
        });
    }
}

function animateSpace() {
    if (document.hidden) {
        animationFrame = null;
        return;
    }

    drawStars();
    createShootingStar();

    animationFrame = requestAnimationFrame(animateSpace);
}

function startSpaceAnimation() {
    if (prefersReducedMotion || animationFrame !== null) return;
    animationFrame = requestAnimationFrame(animateSpace);
}

function stopSpaceAnimation() {
    if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
    }
}

resizeCanvas();

if (!prefersReducedMotion) {
    startSpaceAnimation();
}

window.addEventListener("resize", resizeCanvas);

document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        stopSpaceAnimation();
    } else if (!prefersReducedMotion) {
        startSpaceAnimation();
    }
});

/* ----------------------------------
   SUBTLE 3D MOUSE MOVEMENT
---------------------------------- */

const heroVisual = document.getElementById("heroVisual");

if (heroVisual && !prefersReducedMotion) {
    heroVisual.addEventListener("mousemove", event => {
        const rect = heroVisual.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;

        heroVisual.style.transform =
            `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
    });

    heroVisual.addEventListener("mouseleave", () => {
        heroVisual.style.transform = "perspective(900px) rotateY(0deg) rotateX(0deg)";
    });
}

/* ----------------------------------
   CHAT MESSAGE CREATION
---------------------------------- */

function addMessage(role, content, extraClass = "") {
    const message = document.createElement("div");

    message.className = `message ${role} ${extraClass}`.trim();

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "B" : "✦";

    const messageContent = document.createElement("div");
    messageContent.className = "message-content";
    messageContent.textContent = content;

    message.appendChild(avatar);
    message.appendChild(messageContent);

    messages.appendChild(message);

    chatArea.scrollTop = chatArea.scrollHeight;

    return message;
}

/* ----------------------------------
   TYPING INDICATOR
---------------------------------- */

function showTyping() {
    return addMessage(
        "assistant",
        "Boblue is thinking...",
        "typing"
    );
}

/* ----------------------------------
   SEND MESSAGE
---------------------------------- */

async function sendMessage(text) {
    const message = text.trim();

    if (!message || isProcessing) return;

    isProcessing = true;
    sendBtn.disabled = true;

    welcomeScreen.style.display = "none";

    conversation.push({
        role: "user",
        content: message
    });

    addMessage("user", message);

    messageInput.value = "";
    messageInput.style.height = "auto";

    const typing = showTyping();

    try {
        /*
         * TEMPORARY DEVELOPMENT RESPONSE
         *
         * This is not connected to an AI model yet.
         * We will connect the real AI API in the next stage.
         */

        await new Promise(resolve => setTimeout(resolve, 900));

        typing.remove();

        const reply =
            "Your message has reached Boblue successfully! The new interface and backend are working. I'm currently running in development mode. Real AI intelligence will be connected in the next stage.";

        conversation.push({
            role: "assistant",
            content: reply
        });

        addMessage("assistant", reply);

    } catch (error) {
        typing.remove();

        addMessage(
            "assistant",
            "Something went wrong. Please try again."
        );

        console.error("Boblue chat error:", error);

    } finally {
        isProcessing = false;
        sendBtn.disabled = false;
        messageInput.focus();
    }
}

/* ----------------------------------
   FORM SUBMISSION
---------------------------------- */

chatForm.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage(messageInput.value);
});

/* Enter to send, Shift + Enter for a new line */

messageInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        chatForm.requestSubmit();
    }
});

/* Automatically resize the textarea */

messageInput.addEventListener("input", function() {
    this.style.height = "auto";
    this.style.height = Math.min(this.scrollHeight, 130) + "px";
});

/* ----------------------------------
   SUGGESTED PROMPTS
---------------------------------- */

document.querySelectorAll(".suggestion").forEach(button => {
    button.addEventListener("click", () => {
        sendMessage(button.dataset.prompt);
    });
});

/* ----------------------------------
   CLEAR CONVERSATION
---------------------------------- */

function clearConversation() {
    if (isProcessing) return;

    conversation = [];
    messages.innerHTML = "";

    welcomeScreen.style.display = "block";

    messageInput.value = "";
    messageInput.style.height = "auto";

    chatArea.scrollTop = 0;
    messageInput.focus();
}

clearBtn.addEventListener("click", clearConversation);
newChatBtn.addEventListener("click", clearConversation);

console.log("Boblue AI frontend initialized successfully.");