const modal = document.getElementById("gameModal");
const modalBody = document.getElementById("modalBody");

// SUPABASE CONNECTION
const SUPABASE_URL = "https://hjiqncdubjfrjgsrihti.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_GcCgruiJaijLeydD9M7bbg_ZxfCf0Ke";
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

async function ensureGameAuth() {
    const { data: { session }, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    if (session) return session;

    const { data, error } =
        await supabaseClient.auth.signInAnonymously();

    if (error) throw error;

    return data.session;
}

const OPINIONS_ENDPOINT = `${SUPABASE_URL}/rest/v1/opinions`;

let latestCourtOpinion = "";
let courtSortMode = "trending";
// LIVE JURY REFRESH
let courtRefreshTimer = null;

function supabaseHeaders(extra = {}) {
    return {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        "Content-Type": "application/json",
        ...extra
    };
}

// UNIQUE VOTER ID
function getVoterId() {
    let voterId = localStorage.getItem("chaosVoterId");

    if (!voterId) {
        voterId = crypto.randomUUID();
        localStorage.setItem("chaosVoterId", voterId);
    }

    return voterId;
}

let currentGame = "";
let currentQuestion = 0;
let answers = [];
let selectedQuestions = [];

const QUESTION_COUNT = 10;

// Each question has its own four personalised answers.
// Answers are ordered from lowest to highest chaos.

const questionBanks = {

    problem: {
        title: "Am I The Problem? 🔥",
        description: "Let's investigate your crimes. Be honest.",
        questions: [

            ["Your friend leaves you on read for three days. What do you do?",
                "Assume they're busy and move on.",
                "Send another message like nothing happened.",
                "Post a status hoping they'll see it.",
                "Block them, unblock them, then check if they've noticed."],

            ["Someone corrects you in public. How do you react?",
                "Accept it. Nobody knows everything.",
                "Laugh it off, even though it stings.",
                "Explain why they're not entirely right.",
                "Turn it into a debate you absolutely must win."],

            ["Your friend cancels plans at the last minute.",
                "No worries. Things happen.",
                "Feel disappointed but understand.",
                "Give them a little attitude.",
                "Cancel every future plan and declare the friendship over."],

            ["Someone tells you a secret. What happens next?",
                "It stays with me.",
                "I might accidentally hint at it.",
                "I tell one trusted person.",
                "The group chat will hear about this."],

            ["Your partner asks what's wrong and you say nothing.",
                "Actually explain what's bothering me.",
                "Say nothing but hope they figure it out.",
                "Give short replies until they ask again.",
                "Expect them to become a professional mind reader."],

            ["You see someone you don't like in public.",
                "Say hello politely.",
                "Pretend I didn't notice them.",
                "Avoid eye contact like my life depends on it.",
                "Change direction immediately. Emergency evacuation."],

            ["Your friend gets something you've always wanted.",
                "Celebrate genuinely with them.",
                "Feel a little jealous but stay supportive.",
                "Start comparing our achievements.",
                "Find a way to explain why I deserve it more."],

            ["Someone gives you advice you don't agree with.",
                "Listen and consider their point.",
                "Thank them and do my own thing.",
                "Argue my case for a while.",
                "Ignore everything and later blame them."],

            ["You accidentally hurt someone's feelings.",
                "Apologise sincerely.",
                "Explain that I didn't mean it.",
                "Wait for them to get over it.",
                "Tell them they're being too sensitive."],

            ["Your friend takes a bad picture of you.",
                "Laugh and move on.",
                "Ask them to take another one.",
                "Demand that they delete it.",
                "Threaten to end the friendship over photographic evidence."],

            ["Someone takes hours to reply to your message.",
                "People have lives. It's fine.",
                "Wonder if something is wrong.",
                "Match their energy.",
                "Ignore their next five messages as revenge."],

            ["You win an argument. What's your next move?",
                "Let it go.",
                "Say I told you so.",
                "Remind them why I was right.",
                "Bring it up again six months later."],

            ["Your friend forgets your birthday.",
                "Understand that people forget things.",
                "Mention it casually.",
                "Give them cold treatment.",
                "Remember their birthday just to ignore it."],

            ["Someone borrows your clothes without asking.",
                "Ask them not to do it again.",
                "Complain but let it slide.",
                "Demand an explanation.",
                "Consider this a declaration of war."],

            ["You hear gossip about someone you know.",
                "Stay out of it.",
                "Listen but don't contribute.",
                "Ask questions because I'm curious.",
                "Become the unofficial news correspondent."],

            ["Your friend disagrees with your opinion.",
                "Respect their perspective.",
                "Explain my side.",
                "Keep arguing until they understand.",
                "Question their entire intelligence."],

            ["Someone doesn't invite you to a hangout.",
                "Assume it wasn't personal.",
                "Feel a little left out.",
                "Post something to show I'm having fun too.",
                "Remove myself from their lives dramatically."],

            ["You make a mistake at work or school.",
                "Own it and fix it.",
                "Explain what happened.",
                "Hope nobody notices.",
                "Find someone else to blame."],

            ["Your partner is upset but doesn't want to talk.",
                "Give them space.",
                "Check in later.",
                "Keep asking what's wrong.",
                "Get upset because they're not communicating."],

            ["Someone compliments another person in front of you.",
                "Join in and compliment them too.",
                "Smile and keep it moving.",
                "Wonder why I wasn't complimented.",
                "Immediately start listing my own achievements."],

            ["You accidentally send a message to the wrong person.",
                "Own the mistake.",
                "Delete it and explain.",
                "Pretend it was intentional.",
                "Disappear from the internet."],

            ["Your friend tells you that you've changed.",
                "Ask what they mean.",
                "Reflect on it.",
                "Get defensive.",
                "Tell them they've changed too."],

            ["Someone interrupts you while speaking.",
                "Politely continue.",
                "Wait for them to finish.",
                "Interrupt them back.",
                "Turn the conversation into a competition."],

            ["You are in a group project and someone does less work.",
                "Talk to them about it.",
                "Do my part and move on.",
                "Complain to everyone else.",
                "Expose their entire academic career."],

            ["Your friend starts spending more time with someone else.",
                "I'm happy they have other friends.",
                "Feel a little left out.",
                "Start questioning our friendship.",
                "Investigate the new friendship like a detective."],

            ["Someone criticises your outfit.",
                "Take it lightly.",
                "Ask what they don't like.",
                "Defend my fashion choices.",
                "Criticise their entire wardrobe."],

            ["You are angry during an argument.",
                "Take a break before responding.",
                "Say what's bothering me.",
                "Say things I might regret.",
                "Bring up every mistake they've made since 2019."],

            ["You receive a gift you don't like.",
                "Appreciate the thought.",
                "Say thank you and move on.",
                "Make my disappointment obvious.",
                "Ask if they kept the receipt."],

            ["Your friend tells you they need space.",
                "Respect their boundaries.",
                "Check in after some time.",
                "Keep messaging occasionally.",
                "Show up unannounced to demand answers."],

            ["You realise you were wrong during an argument.",
                "Apologise immediately.",
                "Admit it after a little discussion.",
                "Change the subject.",
                "Find a way to make it their fault."]
        ]
    },

    cooked: {
        title: "How Cooked Am I? 💀",
        description: "A wellness check for people who are definitely not okay.",
        questions: [

            ["Your bank account balance is looking suspicious. What's happening?",
                "Savings are healthy. We're good.",
                "Money is tight but bills are covered.",
                "I'm calculating expenses down to the last coin.",
                "My banking app should come with a counselling service."],

            ["How is your sleep schedule?",
                "Consistent and healthy.",
                "A little irregular.",
                "Sleeping at random hours.",
                "My sleep schedule is a work of fiction."],

            ["How many unfinished tasks do you have?",
                "Almost everything is completed.",
                "A few things are pending.",
                "My to-do list is becoming a novel.",
                "I've abandoned tasks I haven't even started."],

            ["How is your love life?",
                "Healthy and peaceful.",
                "It's complicated sometimes.",
                "The talking stage is stressing me.",
                "Even Cupid has blocked my number."],

            ["How productive have you been lately?",
                "Very productive.",
                "Getting things done slowly.",
                "Mostly planning to be productive.",
                "I've achieved absolutely nothing but exhaustion."],

            ["Your rent or bills are due. How prepared are you?",
                "Everything is already sorted.",
                "I have most of the money.",
                "I'm figuring things out.",
                "I'm negotiating with the universe."],

            ["How often do you procrastinate?",
                "Rarely. I get things done.",
                "Sometimes, but I recover.",
                "Almost every important task.",
                "I procrastinate on recovering from procrastination."],

            ["How is your phone battery management?",
                "Always charged.",
                "Usually above 30%.",
                "I'm constantly searching for a charger.",
                "My phone and I live at 1%."],

            ["How organised is your life?",
                "Everything has a place.",
                "A little messy but manageable.",
                "I forget what I'm doing halfway through.",
                "My life needs a project manager."],

            ["How often do you overthink?",
                "I don't dwell on things.",
                "Occasionally.",
                "I replay conversations constantly.",
                "I have arguments in my head that never happened."],

            ["How is your career or academic progress?",
                "I'm making great progress.",
                "Moving forward gradually.",
                "I feel like I'm falling behind.",
                "Even my backup plan needs a backup plan."],

            ["How many unread messages are waiting for you?",
                "None. Inbox is clean.",
                "A few messages.",
                "Several conversations are waiting.",
                "My WhatsApp notifications need their own postcode."],

            ["How often do you spend money impulsively?",
                "I stick to my budget.",
                "Sometimes I treat myself.",
                "Online shopping knows me personally.",
                "My account balance is a crime scene."],

            ["How is your relationship with your responsibilities?",
                "Everything is under control.",
                "I'm handling most things.",
                "Some things are seriously overdue.",
                "My responsibilities are looking for me."],

            ["How often do you exercise?",
                "Regularly.",
                "A few times a month.",
                "I keep promising to start.",
                "Walking to the fridge is my cardio."],

            ["How is your mental organisation?",
                "Clear-headed and focused.",
                "A few things on my mind.",
                "Too many thoughts at once.",
                "My brain has 47 tabs open and one is playing music."],

            ["How is your eating routine?",
                "Balanced and consistent.",
                "Mostly okay.",
                "Random meals at random times.",
                "I remember food exists when I get dizzy."],

            ["How many subscriptions are charging you?",
                "Only the ones I use.",
                "One or two forgotten ones.",
                "Several subscriptions I should cancel.",
                "Companies are making money from my forgetfulness."],

            ["How often do you compare yourself to others?",
                "I focus on my own journey.",
                "Sometimes, but I recover.",
                "More often than I'd like.",
                "Everyone is winning except the person in my mirror."],

            ["How is your work-life balance?",
                "Healthy and manageable.",
                "A little busy.",
                "Work is taking over my life.",
                "I don't remember what weekends feel like."],

            ["How close are you to achieving your goals?",
                "I'm making serious progress.",
                "I'm getting there.",
                "I've lost some momentum.",
                "My goals are beginning to look like distant relatives."],

            ["How often do you forget important things?",
                "Almost never.",
                "Occasionally.",
                "Quite frequently.",
                "I forget why I entered a room while I'm still entering it."],

            ["How is your confidence lately?",
                "Feeling unstoppable.",
                "Mostly confident.",
                "I doubt myself sometimes.",
                "I need a motivational speaker on speed dial."],

            ["How is your relationship with your alarm clock?",
                "I wake up on time.",
                "One snooze won't hurt.",
                "I negotiate with every alarm.",
                "My alarm clock is basically background music."],

            ["How often do you take proper breaks?",
                "Regularly.",
                "When I remember.",
                "I usually push through exhaustion.",
                "Resting feels like another unfinished task."],

            ["How much of your weekend is actually relaxing?",
                "Almost all of it.",
                "A good balance.",
                "Mostly errands and responsibilities.",
                "Monday arrives before I recover from Friday."],

            ["How is your financial planning?",
                "I budget and save consistently.",
                "I save when possible.",
                "I mostly spend and hope.",
                "My financial plan is 'God when?'."],

            ["How often do you make plans you never execute?",
                "I usually follow through.",
                "Some plans get delayed.",
                "Most plans remain in my notes.",
                "My notes app is a graveyard of ambition."],

            ["How is your social battery?",
                "Always ready to socialise.",
                "I need occasional quiet time.",
                "I cancel plans to stay home.",
                "Even my closest friends need an appointment."],

            ["If life gave you another responsibility today, what happens?",
                "I'll handle it.",
                "I'll make room for it.",
                "I'll need a minute.",
                "Please contact my management."]
        ]
    },

    delulu: {
        title: "Delulu University 🎓",
        description: "Welcome to higher education in questionable thinking.",
        questions: [

            ["Your crush views your story but doesn't reply. What does it mean?",
                "They probably just watched it.",
                "Maybe they're busy.",
                "They're trying to get my attention.",
                "They're secretly in love and fighting their feelings."],

            ["You see 11:11 on the clock. What's happening?",
                "Just another time.",
                "I'll make a little wish.",
                "The universe is sending a message.",
                "My manifestation is loading. I can feel it."],

            ["Your crush smiles at you. What happens next?",
                "Smile back and move on.",
                "Maybe they're being friendly.",
                "I think there's a connection.",
                "Wedding venue research begins immediately."],

            ["You have little money but want a vacation. What's your strategy?",
                "Save until I can afford it.",
                "Look for affordable destinations.",
                "Visualise myself on the beach.",
                "Book the trip. Future me will figure it out."],

            ["Someone likes an old picture of yours. What's your conclusion?",
                "They were probably scrolling.",
                "Maybe they like my pictures.",
                "They definitely visited my profile.",
                "They've been investigating me for months."],

            ["You hear your favourite song randomly. Is it a sign?",
                "Just a coincidence.",
                "Nice timing.",
                "The universe knows my playlist.",
                "This is confirmation that everything I want is coming."],

            ["You see your ex in public. What do you imagine?",
                "Say hello if necessary.",
                "Hope we don't make things awkward.",
                "They'll probably regret losing me.",
                "They'll see my glow-up and reconsider every life decision."],

            ["Your favourite celebrity follows you. What's next?",
                "Cool. That's unexpected.",
                "I'll tell my friends.",
                "Maybe they noticed my content.",
                "Our wedding hashtag is already available."],

            ["You receive an unexpected transfer. What's your first thought?",
                "Check who sent it.",
                "Maybe someone owes me money.",
                "My blessings are arriving.",
                "The universe has finally activated my millionaire package."],

            ["Your crush posts a romantic song. Who is it about?",
                "Probably nobody in particular.",
                "Could be someone they're dating.",
                "Maybe it's about me.",
                "I know it's about me. The lyrics are too specific."],

            ["You imagine your future mansion. How detailed is the vision?",
                "I have a general idea.",
                "I've imagined the rooms.",
                "I've planned the entire interior.",
                "Even the imaginary security guards have uniforms."],

            ["A stranger compliments you. What's your interpretation?",
                "That's nice of them.",
                "They probably think I'm attractive.",
                "The chemistry is undeniable.",
                "This is how every great love story begins."],

            ["You get rejected from an opportunity. What do you think?",
                "I'll learn and try again.",
                "Maybe another opportunity will come.",
                "Something better is waiting.",
                "They rejected greatness. Their loss will be historic."],

            ["You meet someone attractive once. What's your next move?",
                "Enjoy the moment.",
                "Maybe start a conversation.",
                "Try to find them online.",
                "I've already imagined our anniversary."],

            ["You have a business idea but no money. What's the plan?",
                "Start small and save.",
                "Look for investors.",
                "Build the brand and manifest funding.",
                "I'm already giving interviews about my billion-dollar company."],

            ["You see a luxury car. What goes through your mind?",
                "That's a beautiful car.",
                "Maybe I'll own one someday.",
                "I can definitely see myself driving that.",
                "My future car is just waiting for me to arrive."],

            ["Your crush replies after three days. How do you react?",
                "Reply whenever I can.",
                "Wonder why they took so long.",
                "Play it cool and delay my reply.",
                "They were probably drafting the perfect response."],

            ["You make a wish at midnight. How confident are you?",
                "Hopefully it happens.",
                "I believe it could happen.",
                "I know good things are coming.",
                "Consider it done. The universe has received my invoice."],

            ["You see a motivational quote. What happens next?",
                "That's a good reminder.",
                "I'll try to apply it.",
                "This is exactly what I needed.",
                "I'm about to transform my entire life before breakfast."],

            ["You imagine your future family. How far ahead have you planned?",
                "I haven't thought that far.",
                "I've imagined a few things.",
                "I've already picked baby names.",
                "The family Christmas traditions are already scheduled."],

            ["You get a small promotion. What do you tell yourself?",
                "Well deserved.",
                "Good progress.",
                "I'm moving up quickly.",
                "CEO is the only logical next step."],

            ["Someone says you cannot achieve something. What do you do?",
                "Prove them wrong through hard work.",
                "Ignore the negativity.",
                "Use it as motivation.",
                "I'll invite them to my success party just to be petty."],

            ["You have a random dream about your crush. What does it mean?",
                "Dreams can be random.",
                "Maybe they're on my mind.",
                "Perhaps there's a connection.",
                "Our souls are communicating outside working hours."],

            ["You imagine meeting your favourite celebrity. How does it go?",
                "I'd probably ask for a picture.",
                "I'd introduce myself.",
                "We'd have an interesting conversation.",
                "They'd immediately recognise my star quality."],

            ["You wake up feeling lucky. What are you expecting?",
                "Hopefully a good day.",
                "Maybe some good news.",
                "Something amazing is coming.",
                "Today is the day my entire life changes."],

            ["Your crush posts a picture looking amazing. What do you do?",
                "Like the picture.",
                "Leave a nice comment.",
                "Post something equally attractive.",
                "Make sure they see what they're missing."],

            ["You see your dream job advertised. What's your reaction?",
                "Prepare a strong application.",
                "Research the company.",
                "Imagine myself in the office.",
                "I've already practised my acceptance speech."],

            ["You receive a compliment from your boss.",
                "Say thank you.",
                "Feel encouraged.",
                "Start imagining a promotion.",
                "I've mentally moved into the executive office."],

            ["You see a celebrity living your dream lifestyle.",
                "That's impressive.",
                "Maybe I can work towards that.",
                "I can see myself living like that.",
                "They're showing me my future. I'm next."],

            ["Your manifestation hasn't happened yet. What do you do?",
                "Stay patient and keep working.",
                "Adjust my plans.",
                "Manifest even harder.",
                "Reality is simply taking its sweet time to catch up with me."]
        ]
    }
};


// Build question objects from the question banks.
function buildQuestionBank(game) {
    return questionBanks[game].questions.map(item => ({
        question: item[0],
        options: item.slice(1)
    }));
}


// Shuffle questions randomly.
function shuffleArray(array) {
    const shuffled = [...array];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
}


// MODAL FUNCTIONS

function openModal() {
    modal.classList.add("active");
}

function closeModal() {
    stopPublicRoomsUpdates();
    modal.classList.remove("active");
}

modal.addEventListener("click", e => {
    if (e.target === modal) closeModal();
});

document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeModal();
});


// GAME CARD EVENTS

document.querySelectorAll("[data-game]").forEach(card => {
    card.addEventListener("click", () => startGame(card.dataset.game));
});


// START QUIZ

function startGame(game) {

    if (game === "court") {
        showCourt();
        return;
    }

    if (game === "impostor") {
        showImpostor();
        return;
    }

    if (!questionBanks[game]) return;

    currentGame = game;
    currentQuestion = 0;
    answers = [];

    const bank = buildQuestionBank(game);

    selectedQuestions = shuffleArray(bank).slice(0, QUESTION_COUNT);

    openModal();

    modalBody.innerHTML = `
        <span class="section-label">INTERNET CHAOS ORIGINAL</span>
        <h2>${questionBanks[game].title}</h2>
        <p>${questionBanks[game].description}</p>
        <div id="questionArea"></div>
    `;

    showQuestion();
}


// DISPLAY QUESTIONS

function showQuestion() {

    const area = document.getElementById("questionArea");

    if (currentQuestion >= QUESTION_COUNT) {
        showResult();
        return;
    }

    const item = selectedQuestions[currentQuestion];

    const progress = ((currentQuestion + 1) / QUESTION_COUNT) * 100;

    area.innerHTML = `
        <p class="section-label">
            QUESTION ${currentQuestion + 1} OF ${QUESTION_COUNT}
        </p>

        <div style="height:6px;background:#ffffff20;border-radius:20px;margin:12px 0 22px;overflow:hidden;">
            <div style="height:100%;width:${progress}%;background:#b5ff4a;border-radius:20px;transition:width .3s;"></div>
        </div>

        <h3>${item.question}</h3>

        ${item.options.map((option, i) => `
            <button class="modal-option" onclick="selectAnswer(${i})">
                ${option}
            </button>
        `).join("")}
    `;
}


// RECORD ANSWERS

function selectAnswer(index) {

    answers.push(index);

    currentQuestion++;

    showQuestion();
}


// RESULT MESSAGES

const resultMessages = {

    problem: [
        ["Certified Angel 😇", "You're probably a good person. Or you're an excellent liar."],
        ["Minor Menace 😈", "You have your moments. Your friends have probably developed immunity."],
        ["Professional Villain 💀", "You're not the problem. You're the entire season finale."],
        ["Public Enemy No. 1 🚨", "The group chat has held an emergency meeting about you."]
    ],

    cooked: [
        ["You're Surviving 😎", "Life isn't perfect, but at least the Wi-Fi is working."],
        ["Slightly Toasted 🍞", "You're managing. Barely. But we're proud of you."],
        ["Fully Cooked 💀", "Brother, we need to have a serious conversation."],
        ["BURNT TO A CRISP 🔥", "This situation requires prayer, therapy and a financial miracle."]
    ],

    delulu: [
        ["Delulu Intern 🎓", "You have potential. Your imagination is still in training."],
        ["Bachelor of Delusion 🎓", "You have successfully separated yourself from reality."],
        ["Master of Manifestation 🪄", "Reality is becoming a suggestion at this point."],
        ["PHD IN DELUSION 🏆", "Congratulations. You've graduated. Reality has blocked you."]
    ]

};


// DISPLAY RESULT

function showResult() {
    const percentage = Math.round(
        answers.reduce((total, answer) => total + answer, 0) /
        (answers.length * 3) * 100
    );

    const level = Math.min(3, Math.floor(percentage / 25));
    const result = resultMessages[currentGame][level];

    const title = result[0];
    const description = result[1];

    const gameNames = {
        problem: "AM I THE PROBLEM?",
        cooked: "HOW COOKED AM I?",
        delulu: "DELULU UNIVERSITY"
    };

    modalBody.innerHTML = `
        <span class="section-label">THE RESULTS ARE IN</span>

        <div class="share-card" id="shareCard">
            <div class="share-card-top">
                <span>INTERNET CHAOS</span>
                <span>THE INTERNET WASN'T READY.</span>
            </div>

            <div class="share-card-content">
                <p class="share-game">${gameNames[currentGame]}</p>

                <h2>${escapeHTML(title)}</h2>

                <div class="share-score">
                    ${percentage}%
                    <span>CHAOS SCORE</span>
                </div>

                <p class="share-description">
                    ${escapeHTML(description)}
                </p>
            </div>

            <div class="share-card-bottom">
                <span>WHAT'S YOUR CHAOS LEVEL?</span>
                <strong>INTERNET CHAOS ↗</strong>
            </div>
        </div>

        <p>Send this to your friends. Let's see who's worse. 😂</p>

        <button class="modal-action" onclick="shareResultCard()">
            SHARE MY RESULT ↗
        </button>

        <button class="modal-option" onclick="downloadResultCard()">
            DOWNLOAD RESULT CARD ↓
        </button>

        <button class="modal-option" onclick="startGame('${currentGame}')">
            PLAY AGAIN ↻
        </button>
    `;

    localStorage.setItem("chaosLastResult", title);
}

// SHARE RESULT

async function createResultImage() {
    const card = document.getElementById("shareCard");
    if (!card) return null;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    canvas.width = 1080;
    canvas.height = 1350;

    const W = 1080;
    const H = 1350;

    // QUIZ-SPECIFIC THEMES
    const themes = {
        problem: {
            primary: "#ff4d6d",
            secondary: "#a855f7",
            glow: "rgba(255,77,109,0.22)",
            symbol: "!",
            label: "THE VERDICT IS IN"
        },
        cooked: {
            primary: "#ff9f43",
            secondary: "#b5ff4a",
            glow: "rgba(255,159,67,0.22)",
            symbol: "🔥",
            label: "TEMPERATURE CHECK"
        },
        delulu: {
            primary: "#d76dff",
            secondary: "#ff75c3",
            glow: "rgba(215,109,255,0.25)",
            symbol: "✦",
            label: "REALITY IS OPTIONAL"
        }
    };

    const theme = themes[currentGame] || themes.problem;

    const gameNames = {
        problem: "AM I THE PROBLEM?",
        cooked: "HOW COOKED AM I?",
        delulu: "DELULU UNIVERSITY"
    };

    const title = card.querySelector("h2").textContent;
    const score = card.querySelector(".share-score")
        .childNodes[0].textContent.trim();
    const description = card.querySelector(".share-description")
        .textContent.trim();

    // BACKGROUND
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#171126");
    bg.addColorStop(0.55, "#0c0b14");
    bg.addColorStop(1, "#08080e");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // COLOURED GLOW
    const glow = ctx.createRadialGradient(
        850, 300, 20,
        850, 300, 650
    );

    glow.addColorStop(0, theme.glow);
    glow.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // DECORATIVE CIRCLES
    for (let i = 0; i < 12; i++) {
        const x = 100 + Math.random() * 880;
        const y = 250 + Math.random() * 850;

        ctx.beginPath();
        ctx.arc(x, y, 3 + Math.random() * 5, 0, Math.PI * 2);
        ctx.fillStyle = theme.secondary + "55";
        ctx.fill();
    }

    // OUTER BORDER
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 4;
    ctx.strokeRect(35, 35, 1010, 1280);

    // INNER PANEL
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    ctx.beginPath();
    ctx.roundRect(65, 65, 950, 1220, 28);
    ctx.fill();

    // BRANDING
    ctx.fillStyle = "#b5ff4a";
    ctx.font = "bold 42px Arial";
    ctx.fillText("INTERNET CHAOS", 100, 145);

    ctx.fillStyle = "#aaaaaa";
    ctx.font = "22px Arial";
    ctx.fillText("THE INTERNET WASN'T READY.", 102, 185);

    // DIVIDER
    ctx.fillStyle = theme.primary;
    ctx.fillRect(100, 220, 880, 3);

    // QUIZ CATEGORY
    ctx.fillStyle = theme.secondary;
    ctx.font = "bold 30px Arial";
    ctx.fillText(gameNames[currentGame], 100, 315);

    // THEME LABEL
    ctx.fillStyle = theme.primary;
    ctx.font = "bold 23px Arial";
    ctx.fillText(theme.label, 100, 365);

    // DECORATIVE SYMBOL
    ctx.font = "bold 100px Arial";
    ctx.fillStyle = theme.primary + "55";
    ctx.fillText(theme.symbol, 850, 370);

    // RESULT TITLE
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 65px Arial";

    const titleWords = title.toUpperCase().split(" ");
    let titleLine = "";
    let titleY = 470;

    for (const word of titleWords) {
        const test = titleLine + word + " ";

        if (ctx.measureText(test).width > 850) {
            ctx.fillText(titleLine, 100, titleY);
            titleLine = word + " ";
            titleY += 80;
        } else {
            titleLine = test;
        }
    }

    ctx.fillText(titleLine, 100, titleY);

    // SCORE PANEL
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    ctx.beginPath();
    ctx.roundRect(95, 550, 890, 330, 28);
    ctx.fill();

    ctx.strokeStyle = theme.secondary + "99";
    ctx.lineWidth = 3;
    ctx.stroke();

    // SCORE
    ctx.fillStyle = theme.secondary;
    ctx.font = "bold 190px Arial";
    ctx.fillText(score, 145, 755);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px Arial";
    ctx.fillText("CHAOS SCORE", 155, 820);

    // DESCRIPTION
    ctx.fillStyle = "#cccccc";
    ctx.font = "30px Arial";

    const words = description.split(" ");
    let line = "";
    let y = 990;

    for (const word of words) {
        const test = line + word + " ";

        if (ctx.measureText(test).width > 850) {
            ctx.fillText(line, 105, y);
            line = word + " ";
            y += 48;
        } else {
            line = test;
        }
    }

    ctx.fillText(line, 105, y);

    // CHALLENGE CTA
    ctx.fillStyle = theme.primary;
    ctx.font = "bold 29px Arial";
    ctx.fillText("THINK YOU CAN BEAT THIS SCORE?", 105, 1145);

    ctx.fillStyle = "#b5ff4a";
    ctx.font = "bold 32px Arial";
    ctx.fillText("PLAY AT INTERNET-CHAOS.VERCEL.APP ↗", 105, 1200);

    // FOOTER
    ctx.fillStyle = "#999999";
    ctx.font = "23px Arial";
    ctx.fillText("SHARE YOUR CHAOS. CHALLENGE YOUR FRIENDS.", 105, 1260);

    return new Promise(resolve => {
        canvas.toBlob(resolve, "image/png");
    });
}

async function downloadResultCard() {
    const blob = await createResultImage();

    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "internet-chaos-result.png";
    link.click();

    URL.revokeObjectURL(url);
}


async function shareResultCard() {
    const blob = await createResultImage();

    if (!blob) return;

    const file = new File(
        [blob],
        "internet-chaos-result.png",
        { type: "image/png" }
    );

    const card = document.getElementById("shareCard");
    const title = card.querySelector("h2").textContent;
    const score = card.querySelector(".share-score").childNodes[0].textContent.trim();

    const website = "https://internet-chaos.vercel.app";

    const shareText = `I just got ${score} on Internet Chaos 😂

My verdict: ${title}

Think you can beat my chaos level? Take the challenge and find out!

${website}`;

    if (
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
    ) {
        try {
            await navigator.share({
                title: "My Internet Chaos Result 😂",
                text: shareText,
                url: website,
                files: [file]
            });
        } catch (error) {
            if (error.name !== "AbortError") {
                console.error("Sharing failed:", error);
            }
        }
    } else {
        await downloadResultCard();

        try {
            await navigator.clipboard.writeText(shareText);
            alert("Your result card has been downloaded and your challenge message copied! Share them with your friends. 😂");
        } catch (error) {
            alert("Your result card has been downloaded! Share it with your friends. 😂");
        }
    }
}



// HTML ESCAPE

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);

}


// UNPOPULAR OPINION COURT

async function showCourt() {
    openModal();

    modalBody.innerHTML = `
        <span class="section-label">THE PEOPLE'S COURT</span>

        <h2>Unpopular Opinion Court ⚖️</h2>
        
        <div id="courtSubmissionForm">
        <p>Present your controversial opinion. The internet jury is waiting.</p>

        <textarea id="opinionInput" maxlength="300"
            placeholder="I think pineapple belongs on pizza..."
            style="width:100%;height:120px;background:#ffffff0b;border:1px solid #ffffff25;color:white;padding:15px;border-radius:8px;resize:vertical;margin-top:15px;font:inherit;"></textarea>

        <button class="modal-action" onclick="submitOpinion()">
            SUBMIT TO THE JURY ↗
        </button>

        <div id="courtResult"></div>
        </div>

        <div id="courtToastHost" class="court-toast-host" aria-live="polite"></div>

        <div id="publicOpinions" style="margin-top:30px;">
    <h3>🌍 THE PUBLIC JURY</h3>

    <div id="courtOpinionResults">
        <p>Loading opinions...</p>
    </div>
</div>


</div>
    `;

    await loadPublicOpinions();
    startCourtActivityPolling();

    // START LIVE JURY UPDATES
if (courtRefreshTimer) {
    clearInterval(courtRefreshTimer);
}

courtRefreshTimer = setInterval(() => {
    if (!document.querySelector(".court-opinion-details")) {
        loadPublicOpinions();
    }
}, 15000);
}

let courtSearchTerm = "";

let courtSearchTimer = null;

// COURT OPINION PAGINATION

let courtOpinionsOffset = 0;
let courtOpinionsLimit = 15;
let courtHasMoreOpinions = true;
let courtIsLoadingMore = false;
let courtDisplayedOpinions = [];

function searchCourtOpinions() {
    const input = document.getElementById("courtSearchInput");

    if (!input) return;

    courtSearchTerm = input.value.trim();
    courtDisplayedOpinions = [];
    courtHasMoreOpinions = true;
    

    clearTimeout(courtSearchTimer);

    courtSearchTimer = setTimeout(() => {
        loadPublicOpinions();
    }, 350);
}

async function loadMoreCourtOpinions() {
    if (courtIsLoadingMore || !courtHasMoreOpinions) return;

    courtIsLoadingMore = true;

    try {
        await loadPublicOpinions(true);
    } finally {
        courtIsLoadingMore = false;
    }
}

// LOAD PUBLIC OPINIONS

async function loadPublicOpinions(loadMore = false) {
   const container = document.getElementById("courtOpinionResults");
    if (!container) return;

    try {
       const response = await fetch(
       `${OPINIONS_ENDPOINT}?select=id,text,verdict,agree_count,disagree_count,created_at&text=ilike.*${encodeURIComponent(courtSearchTerm)}*&order=created_at.desc&limit=${loadMore ? courtOpinionsLimit : Math.max(courtOpinionsLimit, courtDisplayedOpinions.length)}&offset=${loadMore ? courtDisplayedOpinions.length : 0}`,    {
        method: "GET",
        headers: supabaseHeaders()
    }
);

        if (!response.ok) throw new Error(await response.text());

        let opinions = await response.json();

// Store opinions without losing previously loaded batches
if (loadMore) {
    courtDisplayedOpinions.push(...opinions);
} else {
    courtDisplayedOpinions = opinions;
}

// Check whether another batch may be available
courtHasMoreOpinions = opinions.length === (
    loadMore
        ? courtOpinionsLimit
        : Math.max(courtOpinionsLimit, courtDisplayedOpinions.length)
);

// Display all currently loaded opinions
opinions = [...courtDisplayedOpinions];

        // LOAD PLATFORM-WIDE STATISTICS
let courtStats = {
    total_opinions: opinions.length,
    total_votes: 0
};

try {
    const statsResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/rpc/get_court_stats`,
        {
            method: "POST",
            headers: supabaseHeaders(),
            body: JSON.stringify({})
        }
    );

    if (statsResponse.ok) {
        const stats = await statsResponse.json();

        if (stats.length > 0) {
            courtStats = stats[0];
        }
    }
} catch (error) {
    console.error("Statistics loading error:", error);
}


       // SORT PUBLIC OPINIONS

if (courtSortMode === "trending") {
    opinions.sort((a, b) => {
        const votesA = Number(a.agree_count) + Number(a.disagree_count);
        const votesB = Number(b.agree_count) + Number(b.disagree_count);

        return votesB - votesA;
    });
}

else if (courtSortMode === "controversial") {
    opinions.sort((a, b) => {
        const totalA = Number(a.agree_count) + Number(a.disagree_count);
        const totalB = Number(b.agree_count) + Number(b.disagree_count);

        const scoreA = totalA ? Math.abs(Number(a.agree_count) - Number(a.disagree_count)) / totalA : 1;
        const scoreB = totalB ? Math.abs(Number(b.agree_count) - Number(b.disagree_count)) / totalB : 1;

        return scoreA - scoreB;
    });
}

// NEWEST remains the default database order.

      if (!opinions.length) {
    container.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;margin:12px 0;">
            <span class="live-jury-dot"></span>
            <span style="color:#aaa;font-size:12px;">• Updates every 15 seconds</span>
        </div>

        <div class="court-stats">
            <div class="result-box">
                <small>PUBLIC OPINIONS</small>
                <h2>${courtStats.total_opinions}</h2>
            </div>

            <div class="result-box">
                <small>TOTAL VOTES</small>
                <h2>${courtStats.total_votes}</h2>
            </div>
        </div>

        <div class="court-search-box">
            <input type="search"
                id="courtSearchInput"
                placeholder="Search public opinions..."
                value="${escapeHTML(courtSearchTerm)}"
                onkeydown="if(event.key === 'Enter') searchCourtOpinions()">

            <button type="button" onclick="searchCourtOpinions()">
                🔍
            </button>
        </div>

        <p>No matching opinions found. Try another search! 🔎</p>
    `;
    return;
}  

        container.innerHTML = `
            

<div style="display:flex;align-items:center;gap:8px;margin:12px 0;">
    <span class="live-jury-dot" style="display:inline-block;height:9px;width:9px;background:#39ff88;border-radius:50%;"></span>
    <span style="color:#aaa;font-size:12px;">• Updates every 15 seconds</span>
</div>

<div style="display:flex;gap:12px;flex-wrap:wrap;margin:18px 0;">

    <div class="result-box" style="flex:1;min-width:120px;">
        <small>PUBLIC OPINIONS</small>
        <h2>${courtStats.total_opinions}</h2>
    </div>

    <div class="result-box" style="flex:1;min-width:120px;">
        <small>TOTAL VOTES</small>
        <h2>${courtStats.total_votes}</h2>
    </div>

</div>

<div class="court-search-box">
    <input
        type="search"
        id="courtSearchInput"
        placeholder="Search public opinions..."
        value="${escapeHTML(courtSearchTerm)}"
        onkeydown="if(event.key === 'Enter') searchCourtOpinions()"
    >

    <button type="button"
        onclick="searchCourtOpinions()"
        aria-label="Search opinions">
        🔍
    </button>
</div>

<div class="court-sort-controls">

    <button class="court-sort-btn court-trending ${courtSortMode === 'trending' ? 'active' : ''}"
        onclick="setCourtSortMode('trending')">
        🔥 TRENDING
    </button>

    <button class="court-sort-btn court-newest ${courtSortMode === 'newest' ? 'active' : ''}"
        onclick="setCourtSortMode('newest')">
        🆕 NEWEST
    </button>

    <button class="court-sort-btn court-controversial ${courtSortMode === 'controversial' ? 'active' : ''}"
        onclick="setCourtSortMode('controversial')">
        💀 MOST CONTROVERSIAL
    </button>

</div>

     <div class="court-my-opinions-wrapper">
    <button class="court-my-opinions-btn" onclick="showMyOpinions()">
        👤 MY OPINIONS
    </button>
</div>

            ${opinions.map(opinion => {
                const agree = Number(opinion.agree_count) || 0;
                const disagree = Number(opinion.disagree_count) || 0;
                const total = agree + disagree;

                const agreePercent = total
                    ? Math.round((agree / total) * 100)
                    : 0;

                const disagreePercent = total
                    ? 100 - agreePercent
                    : 0;

                let verdict = "NO VERDICT YET ⚖️";

                if (total > 0) {
                    if (agree > disagree) verdict = "THE PEOPLE AGREE 🟢";
                    else if (disagree > agree) verdict = "THE PEOPLE DISAGREE 🔴";
                    else verdict = "THE JURY IS DIVIDED ⚖️";
                }

                return `
                <div class="result-box court-opinion-card"
                      onclick="showOpinionDetails(${opinion.id})"
                      style="cursor:pointer;">
                <h3>${verdict}</h3>

                        <p>"${escapeHTML(opinion.text)}"</p>

                        <small style="color:#aaa;">
                            ${new Date(opinion.created_at).toLocaleDateString()}
                        </small>

                        <small style="display:block; margin-top:10px; color:#b6ff42; font-size:10px; letter-spacing:1px; font-weight:800;">
                           ↗ CLICK TO VIEW DETAILS
                         </small>

                        <div style="margin-top:20px;">
                            <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:7px;">
                                <span>🟢 AGREE</span>
                                <strong>${agreePercent}%</strong>
                            </div>

                            <div style="height:10px;background:#ffffff18;border-radius:20px;overflow:hidden;">
                                <div style="height:100%;width:${agreePercent}%;background:#39ff88;border-radius:20px;transition:width 0.8s ease;"></div>
                            </div>

                            <div style="display:flex;justify-content:space-between;font-size:13px;margin:15px 0 7px;">
                                <span>🔴 DISAGREE</span>
                                <strong>${disagreePercent}%</strong>
                            </div>

                            <div style="height:10px;background:#ffffff18;border-radius:20px;overflow:hidden;">
                                <div style="height:100%;width:${disagreePercent}%;background:#ff4567;border-radius:20px;transition:width 0.8s ease;"></div>
                            </div>
                        </div>

                        <p style="margin-top:15px;font-size:13px;color:#aaa;">
                            ${total} total votes
                        </p>

                       <div class="court-vote-actions">
    <button class="court-vote-btn court-agree"
    onclick="event.stopPropagation(); voteOnOpinion(${opinion.id}, 'agree')"
        <span>👍</span>
        <span>AGREE</span>
        <strong>${agree}</strong>
    </button>

    <button class="court-vote-btn court-disagree"
        onclick="event.stopPropagation(); voteOnOpinion(${opinion.id}, 'disagree')"
        <span>👎</span>
        <span>DISAGREE</span>
        <strong>${disagree}</strong>
    </button>
</div>
</div>
                `;
            }).join("")}

            ${courtHasMoreOpinions ? `
    <button class="court-load-more-btn"
        onclick="loadMoreCourtOpinions()"
        ${courtIsLoadingMore ? "disabled" : ""}>
        ${courtIsLoadingMore ? "LOADING..." : "LOAD MORE OPINIONS ↓"}
    </button>
` : ""}
        `;


    } catch (error) {
        console.error("Court loading error:", error);

        container.innerHTML = `
            <h3>🌍 THE PUBLIC JURY</h3>
            <p>Couldn't load opinions. Please refresh and try again.</p>
        `;
    }
}

// CHANGE COURT SORTING


function setCourtSortMode(mode) {
    courtSortMode = mode;

    courtDisplayedOpinions = [];
    courtHasMoreOpinions = true;

    loadPublicOpinions();
}

let opinionDetailsTimer = null;

// OPINION DETAILS VIEW

function showOpinionDetails(opinionId) {
    const submissionForm = document.getElementById("courtSubmissionForm");
if (submissionForm) submissionForm.style.display = "none";
    const container = document.getElementById("courtOpinionResults");
    if (!container) return;

    const opinion = courtDisplayedOpinions.find(
        item => String(item.id) === String(opinionId)
    );

    if (!opinion) {
        console.error("Opinion not found:", opinionId);
        return;
    }

    const agree = Number(opinion.agree_count) || 0;
    const disagree = Number(opinion.disagree_count) || 0;
    const total = agree + disagree;

    const agreePercent = total
        ? Math.round((agree / total) * 100)
        : 0;

    const disagreePercent = total
        ? 100 - agreePercent
        : 0;

    let verdict = "NO VERDICT YET ⚖️";

    if (total > 0) {
        if (agree > disagree) {
            verdict = "THE PEOPLE AGREE 🟢";
        } else if (disagree > agree) {
            verdict = "THE PEOPLE DISAGREE 🔴";
        } else {
            verdict = "THE JURY IS DIVIDED ⚖️";
        }
    }

    const date = opinion.created_at
        ? new Date(opinion.created_at).toLocaleDateString()
        : "Unknown date";

    container.innerHTML = `
        <div class="result-box court-opinion-details">

            <h3>⚖️ OPINION UNDER REVIEW</h3>

            <h2>${escapeHTML(opinion.text)}</h2>

            <p style="color:#aaa;">
                Submitted: ${escapeHTML(date)}
            </p>

            <hr style="border-color:#ffffff20;margin:20px 0;">

            <h3>${verdict}</h3>

            <h2 style="font-size:32px;color:#b6ff42;">
                ${total}
            </h2>

            <p style="color:#aaa;">TOTAL VOTES</p>

            <div style="margin-top:25px;text-align:left;">

                <div style="display:flex;justify-content:space-between;">
                    <strong>🟢 AGREE</strong>
                    <strong>${agreePercent}% (${agree})</strong>
                </div>

                <div style="height:12px;background:#ffffff18;border-radius:20px;overflow:hidden;margin:10px 0 20px;">
                    <div style="height:100%;width:${agreePercent}%;background:#39ff88;"></div>
                </div>

                <div style="display:flex;justify-content:space-between;">
                    <strong>🔴 DISAGREE</strong>
                    <strong>${disagreePercent}% (${disagree})</strong>
                </div>

                <div style="height:12px;background:#ffffff18;border-radius:20px;overflow:hidden;margin:10px 0;">
                    <div style="height:100%;width:${disagreePercent}%;background:#ff4567;"></div>
                </div>

            </div>

            <button class="modal-action"
                onclick="document.getElementById('courtSubmissionForm').style.display='block'; loadPublicOpinions()"
                style="margin-top:25px;">
                ← BACK TO PUBLIC JURY
            </button>

        </div>
    `;
}

// CAST A VOTE

async function voteOnOpinion(opinionId, vote) {
    console.log("VOTE RECEIVED:", vote);
    try {
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/rpc/vote_on_opinion`,
            {
                method: "POST",
                headers: supabaseHeaders(),
                body: JSON.stringify({
                    p_opinion_id: opinionId,
                    p_voter_id: getVoterId(),
                    p_vote: vote
                })
            }
        );

        if (!response.ok) throw new Error(await response.text());

        const success = await response.json();

        if (!success) {
            alert("You've already voted on this opinion! 👀");
            return;
        }

        await loadPublicOpinions();

    } catch (error) {
        console.error("Voting error:", error);
        alert("Your vote couldn't be submitted. Please try again.");
    }
}


// SUBMIT OPINION

async function submitOpinion() {
    const input = document.getElementById("opinionInput");
    const result = document.getElementById("courtResult");

    const opinion = input.value.trim();

    if (opinion.length < 5) {
        alert("That's not an opinion. Give the jury something to work with!");
        return;
    }

    result.innerHTML = `<p>Submitting your case to the jury...</p>`;

    try {
        const response = await fetch(OPINIONS_ENDPOINT, {
            method: "POST",
            headers: supabaseHeaders({
                Prefer: "return=minimal"
            }),
           body: JSON.stringify({
    text: opinion,
    verdict: "AWAITING THE JURY ⚖️",
    author_id: getVoterId()
})
        });

        if (!response.ok) throw new Error(await response.text());

        result.innerHTML = `
            <div class="result-box">
                <h3>CASE SUBMITTED! ⚖️</h3>
                <p>"${escapeHTML(opinion)}"</p>
                <p>Your verdict is now in the hands of the internet.</p>
            </div>

            <button class="modal-action" onclick="showCourt()">
                VIEW THE PUBLIC JURY ↗
            </button>
        `;

        input.value = "";

        await loadPublicOpinions();

    } catch (error) {
        console.error("Opinion submission error:", error);

        result.innerHTML = `
            <div class="result-box">
                <h3>SUBMISSION FAILED 💀</h3>
                <p>Your opinion couldn't reach the jury. Please try again.</p>
            </div>
        `;
    }
}

// SHOW MY OPINIONS

async function showMyOpinions() {
    const container = document.getElementById("courtOpinionResults");
    if (!container) return;

    container.innerHTML = `
        <h3>👤 MY OPINIONS</h3>
        <p>Loading your submissions...</p>
    `;

    try {
        const response = await fetch(
            `${OPINIONS_ENDPOINT}?select=id,text,verdict,agree_count,disagree_count,created_at&author_id=eq.${encodeURIComponent(getVoterId())}&order=created_at.desc`,
            {
                method: "GET",
                headers: supabaseHeaders()
            }
        );

        if (!response.ok) throw new Error(await response.text());

        const opinions = await response.json();

        if (!opinions.length) {
            container.innerHTML = `
                <h3>👤 MY OPINIONS</h3>
                <p>You haven't submitted any opinions yet. 😂</p>
                <button class="modal-action" onclick="loadPublicOpinions()">
                    BACK TO PUBLIC JURY ↗
                </button>
            `;
            return;
        }

        container.innerHTML = `
            <h3>👤 MY OPINIONS (${opinions.length})</h3>

            ${opinions.map(opinion => `
                <div class="result-box court-opinion-card">
                    <p>${escapeHTML(opinion.text)}</p>

                    <p>
                        👍 ${Number(opinion.agree_count) || 0}
                        &nbsp; | &nbsp;
                        👎 ${Number(opinion.disagree_count) || 0}
                    </p>

                    <small>${escapeHTML(opinion.verdict || "NO VERDICT YET")}</small>
                </div>
            `).join("")}

            <button class="modal-action" onclick="loadPublicOpinions()">
                BACK TO PUBLIC JURY ↗
            </button>
        `;

    } catch (error) {
        console.error("My opinions error:", error);

        container.innerHTML = `
            <h3>👤 MY OPINIONS</h3>
            <p>Couldn't load your opinions. Please try again.</p>
        `;
    }
}

// FLOATING COURT ACTIVITY NOTIFICATIONS

let courtActivityTimer = null;
let courtActivityQueue = [];
let courtActivityShowing = false;
let lastCourtActivityId = null;
let courtActivityInitialized = false;

async function checkCourtActivity() {
    const host = document.getElementById("courtToastHost");
    if (!host) return;

    try {
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/court_activity?select=id,activity_type,opinion_text,created_at&order=created_at.desc&limit=10`,
            {
                method: "GET",
                headers: supabaseHeaders()
            }
        );

        if (!response.ok) throw new Error(await response.text());

        const activities = await response.json();

        if (!activities.length) return;

        // First check establishes the latest activity as our starting point.
        if (!courtActivityInitialized) {
            lastCourtActivityId = activities[0].id;
            courtActivityInitialized = true;
            return;
        }

        const newActivities = [];

        for (const activity of activities) {
            if (String(activity.id) === String(lastCourtActivityId)) {
                break;
            }

            newActivities.push(activity);
        }

        lastCourtActivityId = activities[0].id;

        // Display older unseen activities first.
        newActivities.reverse().forEach(activity => {
            courtActivityQueue.push(activity);
        });

        showNextCourtNotification();

    } catch (error) {
        console.error("Court activity check failed:", error);
    }
}

function showNextCourtNotification() {
    const host = document.getElementById("courtToastHost");

    if (!host || courtActivityShowing || !courtActivityQueue.length) {
        return;
    }

    const activity = courtActivityQueue.shift();

    const messages = {
        new_opinion: "⚖️ A new opinion entered the courtroom!",
        agree: "🟢 Someone agreed with an opinion!",
        disagree: "🔴 Someone disagreed with an opinion!"
    };

    const message = messages[activity.activity_type] ||
        "⚡ New community activity!";

    const toast = document.createElement("div");
    toast.className = "court-toast";

    const heading = document.createElement("strong");
    heading.textContent = message;

    const preview = document.createElement("p");
    preview.textContent = activity.opinion_text
        ? `"${activity.opinion_text}"`
        : "The internet is making its voice heard.";

    const close = document.createElement("button");
    close.className = "court-toast-close";
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "Dismiss notification");

    toast.append(heading, preview, close);
    host.appendChild(toast);

    courtActivityShowing = true;

    requestAnimationFrame(() => {
        toast.classList.add("show");
    });

    let dismissed = false;

    function dismissToast() {
        if (dismissed) return;
        dismissed = true;

        clearTimeout(autoDismiss);

        toast.classList.remove("show");

        setTimeout(() => {
            toast.remove();
            courtActivityShowing = false;
            showNextCourtNotification();
        }, 350);
    }

    close.addEventListener("click", dismissToast);

    const autoDismiss = setTimeout(dismissToast, 6000);
}

function startCourtActivityPolling() {
    if (courtActivityTimer) {
        clearInterval(courtActivityTimer);
    }

    courtActivityInitialized = false;
    courtActivityQueue = [];
    courtActivityShowing = false;

    checkCourtActivity();

    courtActivityTimer = setInterval(() => {
        checkCourtActivity();
    }, 15000);
}


// THE IMPOSTOR — ONLINE MULTIPLAYER

let impostorRoom = null;
let impostorPlayer = null;
let impostorChannel = null;
let impostorRefreshTimer = null;
let impostorHeartbeatTimer = null;
let impostorCountdownTimer = null;
let currentImpostorRoomData = null;
let myGameRole = null;
let publicRoomsChannel = null;
let publicRoomsRefreshTimer = null;


function updateImpostorCountdown() {
    const timer = document.getElementById("impostorCountdown");

    if (!timer || !currentImpostorRoomData) return;

    const room = currentImpostorRoomData;

    const deadline = room.status === "discussion"
        ? room.discussion_ends_at
        : room.status === "voting"
            ? room.voting_ends_at
            : null;

    if (!deadline) {
        timer.textContent = "";
        return;
    }

    const remaining = Math.max(
        0,
        Math.ceil((new Date(deadline).getTime() - Date.now()) / 1000)
    );

    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;

    timer.textContent =
        `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function showImpostor() {
    stopPublicRoomsUpdates();
    openModal();

    modalBody.innerHTML = `
        <span class="section-label">ONLINE MULTIPLAYER CHAOS</span>
        <h2>The Impostor 🎮</h2>
        <p>Play with friends from different phones and computers.</p>

        <div class="result-box">
            <h3>HOW IT WORKS</h3>
            <p>• Create a public or private room.</p>
            <p>• Browse public rooms or join privately with a code.</p>
            <p>• Find the impostor before they fool everyone.</p>
            <p>• Chat, discuss and vote inside the game.</p>
        </div>

        <input id="gameUsername" maxlength="20"
            placeholder="Enter your username"
            class="game-input">

        <h3 style="margin-top:20px;">CREATE A ROOM</h3>

        <input id="gameRoomName" maxlength="40"
            placeholder="Give your room a name"
            class="game-input">

        <select id="gameRoomVisibility" class="game-input">
            <option value="false">🔒 Private Room</option>
            <option value="true">🌍 Public Room</option>
        </select>

        <button class="modal-action" onclick="createImpostorRoom()">
            CREATE ROOM ↗
        </button>

        ${localStorage.getItem("impostorLastRoom") ? `
    <button class="modal-option"
        onclick="reconnectToPreviousImpostorRoom()">
        ↻ REJOIN PREVIOUS GAME
    </button>
` : ""}

        <div style="text-align:center;margin:20px 0;">
            OR JOIN A GAME
        </div>

        <button class="modal-action" onclick="browsePublicRooms()">
            🌍 BROWSE PUBLIC ROOMS
        </button>

        <input id="gameRoomCode" maxlength="8"
            placeholder="ENTER 8-CHARACTER PRIVATE ROOM CODE"
            class="game-input"
            style="text-transform:uppercase;">

        <button class="modal-option" onclick="joinImpostorRoom()">
            JOIN PRIVATE ROOM ↗
        </button>

        <div id="gameNotice"></div>
    `;
}

function gameNotice(message) {
    const box = document.getElementById("gameNotice");
    if (box) box.innerHTML = `<p style="color:#ff9f9f;">${escapeHTML(message)}</p>`;
}

async function prepareGameConnection() {
    if (!window.supabase || !supabaseClient) {
        throw new Error("Supabase has not loaded. Refresh the page and try again.");
    }

    await ensureGameAuth();
}

async function createImpostorRoom() {
    const username = document.getElementById("gameUsername").value.trim();
    const roomName = document.getElementById("gameRoomName").value.trim();
    const isPublic = document.getElementById("gameRoomVisibility").value === "true";

    if (username.length < 2 || username.length > 20) {
        gameNotice("Username must be between 2 and 20 characters.");
        return;
    }

    if (roomName.length > 40) {
        gameNotice("Room name cannot exceed 40 characters.");
        return;
    }

    try {
        await prepareGameConnection();

        const { data, error } = await supabaseClient.rpc(
            "create_game_room",
            {
                p_username: username,
                p_is_public: isPublic,
                p_room_name: roomName || null
            }
        );

        if (error) throw error;

        const result = Array.isArray(data) ? data[0] : data;

        await enterImpostorRoom(result, true);

    } catch (error) {
        console.error(error);
        gameNotice(error.message || "Could not create the room.");
    }
}


async function browsePublicRooms() {
    const username = document.getElementById("gameUsername")?.value.trim()
        || window.impostorBrowseUsername;

    if (!username || username.length < 2 || username.length > 20) {
        gameNotice("Enter a username between 2 and 20 characters first.");
        return;
    }

    window.impostorBrowseUsername = username;

    try {
        await prepareGameConnection();

        modalBody.innerHTML = `
            <span class="section-label">OPEN TO EVERYONE</span>
            <h2>Public Rooms 🌍</h2>
            <p>Choose a room and jump into the chaos.</p>

            <div style="display:flex;align-items:center;gap:8px;margin:15px 0;">
                <span style="width:9px;height:9px;background:#39ff88;border-radius:50%;"></span>
                <span style="color:#39ff88;font-size:12px;font-weight:bold;">
                    LIVE ROOM BROWSER
                </span>
            </div>

            <div id="publicRoomList">
                <p>Loading public rooms...</p>
            </div>

            <button class="modal-option" onclick="showImpostor()">
                ← BACK
            </button>
        `;

        await refreshPublicRoomsList();

        if (publicRoomsChannel) {
            await supabaseClient.removeChannel(publicRoomsChannel);
        }

        if (publicRoomsRefreshTimer) {
            clearInterval(publicRoomsRefreshTimer);
        }

        publicRoomsChannel = supabaseClient
            .channel("public-room-browser")
            .on("postgres_changes", {
                event: "*",
                schema: "public",
                table: "game_rooms"
            }, refreshPublicRoomsList)
            .on("postgres_changes", {
                event: "*",
                schema: "public",
                table: "game_players"
            }, refreshPublicRoomsList)
            .subscribe();

        // Backup refresh in case a realtime event is missed.
        publicRoomsRefreshTimer = setInterval(
            refreshPublicRoomsList,
            15000
        );

    } catch (error) {
        console.error(error);
        gameNotice(error.message || "Could not load public rooms.");
    }
}


async function refreshPublicRoomsList() {
    const list = document.getElementById("publicRoomList");
    if (!list) return;

    try {
        const { data, error } = await supabaseClient.rpc(
            "list_public_game_rooms"
        );

        if (error) throw error;

        if (!document.getElementById("publicRoomList")) return;

        if (!data || data.length === 0) {
            list.innerHTML = `
                <div class="result-box">
                    <p>No public rooms available right now.</p>
                    <p>Be the first to create one!</p>
                </div>
            `;
            return;
        }

        list.innerHTML = data.map(room => `
            <div class="result-box" style="margin:12px 0;">
                <h3>${escapeHTML(room.room_name || "Unnamed Room")}</h3>
                <p>Host: ${escapeHTML(room.host_username)}</p>
                <p>Players: ${room.player_count}/10</p>

                <button class="modal-action"
                    onclick="joinPublicImpostorRoom('${room.room_id}')">
                    JOIN ROOM ↗
                </button>
            </div>
        `).join("");

    } catch (error) {
        console.error("Public room refresh failed:", error);
    }
}


function stopPublicRoomsUpdates() {
    if (publicRoomsChannel) {
        supabaseClient.removeChannel(publicRoomsChannel);
        publicRoomsChannel = null;
    }

    if (publicRoomsRefreshTimer) {
        clearInterval(publicRoomsRefreshTimer);
        publicRoomsRefreshTimer = null;
    }
}

async function joinPublicImpostorRoom(roomId) {
    const username = document.getElementById("gameUsername")?.value.trim()
        || window.impostorBrowseUsername;

    if (!username || username.length < 2 || username.length > 20) {
        gameNotice("Enter a valid username.");
        return;
    }

    try {
        await prepareGameConnection();

        const { data, error } = await supabaseClient.rpc(
            "join_public_game_room",
            {
                p_room_id: roomId,
                p_username: username
            }
        );

        if (error) throw error;

        const result = Array.isArray(data) ? data[0] : data;

        await enterImpostorRoom(result, false);

    } catch (error) {
        console.error(error);
        alert(error.message || "Could not join the public room.");
    }
}

async function joinImpostorRoom() {
    const username = document.getElementById("gameUsername").value.trim();
    const roomCode = document.getElementById("gameRoomCode").value.trim().toUpperCase();

    if (username.length < 2 || username.length > 20) {
        gameNotice("Username must be between 2 and 20 characters.");
        return;
    }

    if (roomCode.length !== 8) {
        gameNotice("Enter a valid 8-character room code.");
        return;
    }

    try {
        await prepareGameConnection();

        const { data, error } = await supabaseClient.rpc(
            "join_game_room",
            {
                p_room_code: roomCode,
                p_username: username
            }
        );

        if (error) throw error;

        const result = Array.isArray(data) ? data[0] : data;

        await enterImpostorRoom(result, false);

    } catch (error) {
        console.error(error);
        gameNotice(error.message || "Could not join the room.");
    }
}

async function sendImpostorHeartbeat() {
    if (!impostorRoom || !impostorPlayer) return;

    const { error } = await supabaseClient.rpc(
        "heartbeat_game_player",
        {
            p_room_code: impostorRoom
        }
    );

    if (error) {
        console.error("Heartbeat failed:", error.message);
    }
}

async function reconnectToPreviousImpostorRoom() {
    const roomCode = localStorage.getItem("impostorLastRoom");

    if (!roomCode) {
        alert("No previous game session found.");
        return;
    }

    try {
        await prepareGameConnection();

        const { data, error } = await supabaseClient.rpc(
            "reconnect_game_player",
            {
                p_room_code: roomCode
            }
        );

        if (error) throw error;

        if (!data) {
            localStorage.removeItem("impostorLastRoom");
            alert("This game session is no longer available.");
            showImpostor();
            return;
        }

        await enterImpostorRoom(data, data.is_host);

    } catch (error) {
        console.error("Reconnection failed:", error);
        alert("Couldn't reconnect. Please try again.");
    }
}

async function enterImpostorRoom(playerData, isHost) {
    impostorPlayer = playerData;
    impostorRoom = playerData.room_code;
    myGameRole = null;

    localStorage.setItem("impostorRoom", playerData.room_code);

    renderImpostorLobby();

    await refreshImpostorRoom();

    subscribeToImpostorRoom();

    if (impostorRefreshTimer) clearInterval(impostorRefreshTimer);

    impostorRefreshTimer = setInterval(refreshImpostorRoom, 4000);

    // Start automatic player heartbeat
    if (impostorHeartbeatTimer) {
        clearInterval(impostorHeartbeatTimer);
    }

    await sendImpostorHeartbeat();

    impostorHeartbeatTimer = setInterval(
        sendImpostorHeartbeat,
        15000
    );
}

function renderImpostorLobby() {
    modalBody.innerHTML = `
        <span class="section-label">ONLINE MULTIPLAYER CHAOS</span>
        <h2>You're in! 🎮</h2>

        <div id="impostorRoomContent">
            <p>Loading room...</p>
        </div>

        <div style="margin-top:25px;">
            <button class="modal-option"
                onclick="leaveImpostorRoom()"
                style="border:1px solid #ff4567;color:#ff4567;">
                🚪 LEAVE GAME
            </button>
        </div>
    `;
}

async function leaveImpostorRoom() {
    if (!impostorRoom || !impostorPlayer) {
        showImpostor();
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to leave this game?"
    );

    if (!confirmed) return;

    try {
        const { data, error } = await supabaseClient.rpc(
            "leave_game_room",
            {
                p_room_code: impostorRoom
            }
        );

        if (error) throw error;

        // Stop automatic room refresh
        if (impostorRefreshTimer) {
            clearInterval(impostorRefreshTimer);
            impostorRefreshTimer = null;
        }

        // Stop player heartbeat
        if (impostorHeartbeatTimer) {
            clearInterval(impostorHeartbeatTimer);
            impostorHeartbeatTimer = null;
        }

        // Disconnect realtime subscription
        if (impostorChannel) {
            await supabaseClient.removeChannel(impostorChannel);
            impostorChannel = null;
        }

        // Clear current player session
        impostorRoom = null;
        impostorPlayer = null;
        myGameRole = null;

        localStorage.removeItem("impostorRoom");
        localStorage.removeItem("impostorLastRoom");

        showImpostor();

        if (data?.host_transferred) {
            alert("You left successfully. A new host has been selected.");
        } else if (data?.room_deleted) {
            alert("You left successfully. The room has been deleted.");
        } else {
            alert("You have successfully left the game.");
        }

    } catch (error) {
        console.error("Leave game error:", error);
        alert(error.message || "Could not leave the game. Try again.");
    }
}

async function copyImpostorCode() {
    try {
        await navigator.clipboard.writeText(impostorRoom);
        alert("Room code copied! Send it to your friends. 😂");
    } catch {
        alert("Your room code is: " + impostorRoom);
    }
}

async function refreshImpostorRoom() {
    if (!impostorRoom || !impostorPlayer) return;

    try {
        const { data: room, error: roomError } = await supabaseClient
            .from("game_rooms")
            .select("*")
            .eq("room_code", impostorRoom)
            .single();

        if (roomError) throw roomError;

        const phaseDeadline = room.status === "discussion"
    ? room.discussion_ends_at
    : room.status === "voting"
        ? room.voting_ends_at
        : null;

if (
    room.status === "voting" ||
    (
        phaseDeadline &&
        new Date(phaseDeadline).getTime() <= Date.now()
    )
) {
    const { data: phaseData, error: phaseError } = await supabaseClient.rpc(
        "advance_impostor_game_phases",
        { p_room_code: impostorRoom }
    );

    if (phaseError) {
        console.error("Phase transition failed:", phaseError.message);
    } else if (phaseData?.status && phaseData.status !== room.status) {
        return refreshImpostorRoom();
    }
}

        currentImpostorRoomData = room;

if (room.status === "discussion" || room.status === "voting") {
    updateImpostorCountdown();

    if (!impostorCountdownTimer) {
        impostorCountdownTimer = setInterval(
            updateImpostorCountdown,
            1000
        );
    }

} else {
    if (impostorCountdownTimer) {
        clearInterval(impostorCountdownTimer);
        impostorCountdownTimer = null;
    }
}

        const { data: players, error: playersError } = await supabaseClient
            .from("game_players")
            .select("id, username, is_host, is_connected")
            .eq("room_id", room.id)
            .order("joined_at");

        if (playersError) throw playersError;

        const { data: messages, error: messagesError } = await supabaseClient
            .from("game_messages")
            .select("*")
            .eq("room_id", room.id)
            .order("created_at", { ascending: true })
            .limit(100);

        if (messagesError) throw messagesError;

     const myPlayer = players.find(p => p.id === impostorPlayer.player_id);

if (!myPlayer) throw new Error("Your player session was not found.");

// Keep the local host status synchronized with the database
impostorPlayer.is_host = myPlayer.is_host;

        if (room.status === "waiting") {
            renderWaitingRoom(players, room);
        } else if (room.status === "discussion") {
            await renderDiscussion(players, room, messages);
        } else if (room.status === "voting") {
            renderVoting(players, room, messages);
        } else if (room.status === "finished") {
            await renderFinishedRoom(players, room);
        }

    } catch (error) {
        console.error("Room refresh failed:", error);
    }
}

function getPlayerAvatarHTML(username, size = 44) {
    const avatars = [
        { emoji: "🦊", color: "#713f12" },
        { emoji: "🐼", color: "#374151" },
        { emoji: "🐸", color: "#166534" },
        { emoji: "🐯", color: "#9a3412" },
        { emoji: "🐵", color: "#78350f" },
        { emoji: "🐙", color: "#6b21a8" },
        { emoji: "🦄", color: "#86198f" },
        { emoji: "🐧", color: "#1e40af" },
        { emoji: "🐻", color: "#854d0e" },
        { emoji: "🐺", color: "#475569" },
        { emoji: "🐱", color: "#9d174d" },
        { emoji: "🐲", color: "#166534" }
    ];

    let hash = 0;

    for (let i = 0; i < username.length; i++) {
        hash = (hash * 31 + username.charCodeAt(i)) | 0;
    }

    const avatar = avatars[Math.abs(hash) % avatars.length];

    return `
        <span title="${escapeHTML(username)}"
            style="
                display:inline-flex;
                align-items:center;
                justify-content:center;
                width:${size}px;
                height:${size}px;
                min-width:${size}px;
                border-radius:50%;
                background:${avatar.color};
                font-size:${size * 0.55}px;
                border:2px solid #ffffff35;
            ">
            ${avatar.emoji}
        </span>
    `;
}

function renderWaitingRoom(players, room) {
    const content = document.getElementById("impostorRoomContent");
    if (!content) return;

    const isHost = impostorPlayer.is_host;

    content.innerHTML = `
        <div class="result-box">
            <h2>${escapeHTML(room.room_name || "Impostor Room")}</h2>

            <p>
                ${room.is_public ? "🌍 PUBLIC ROOM" : "🔒 PRIVATE ROOM"}
            </p>

            ${!room.is_public ? `
                <p>Share this code with your friends:</p>
                <h2 style="letter-spacing:5px;">
                    ${escapeHTML(impostorRoom)}
                </h2>
                <button class="modal-option" onclick="copyImpostorCode()">
                    COPY ROOM CODE
                </button>
            ` : `
                <p>Anyone can discover and join this room.</p>
            `}
        </div>

        <h3>PLAYERS (${players.length}/10)</h3>

        <div class="result-box">
            ${players.map(p => `
            <div style="display:flex;align-items:center;gap:12px;margin:12px 0;">
    ${getPlayerAvatarHTML(p.username)}
    <strong>${escapeHTML(p.username)}</strong>
    ${p.is_host ? "👑 HOST" : ""}
</div>
                `).join("")}
        </div>

        <p>At least 4 players are needed to start.</p>

        ${isHost ? `
            <button class="modal-action"
                ${players.length < 4 ? "disabled" : ""}
                onclick="startOnlineImpostor()">
                START GAME ↗
            </button>
        ` : `<p>Waiting for the host to start the game...</p>`}
    `;
}

async function startOnlineImpostor() {
    try {
        const { error } = await supabaseClient.rpc(
            "start_impostor_game",
            { p_room_code: impostorRoom }
        );

        if (error) throw error;

        await refreshImpostorRoom();

    } catch (error) {
        alert(error.message || "Could not start the game.");
    }
}

async function getMyImpostorRole() {
    const { data, error } = await supabaseClient.rpc(
        "get_my_game_role",
        { p_room_code: impostorRoom }
    );

    if (error) throw error;

    myGameRole = Array.isArray(data) ? data[0] : data;

    return myGameRole;
}

async function renderDiscussion(players, room, messages) {
    const content = document.getElementById("impostorRoomContent");
    if (!content) return;

    const role = await getMyImpostorRole();

    let discussion = document.getElementById("impostorDiscussion");

    if (!discussion) {
        content.innerHTML = `
            <div id="impostorDiscussion">
                <h3>ROUND ${room.round_number} — DISCUSSION</h3>

                <div class="result-box">
    <p>DISCUSSION ENDS IN</p>
    <h2 id="impostorCountdown">5:00</h2>
</div>

                <div class="result-box">
                    <p>Your secret word:</p>
                    <h2>${escapeHTML(role.private_word || "No word assigned")}</h2>
                    <p>
                        ${role.assigned_role === "impostor"
                            ? "You're the impostor. Blend in and don't get caught. 💀"
                            : "You're a civilian. Find the impostor. 👀"}
                    </p>
                </div>

                <h3>PLAYERS IN THIS ROUND</h3>

<div class="result-box">
    ${players.map(p => `
        <div style="display:flex;align-items:center;gap:12px;margin:12px 0;">
            ${getPlayerAvatarHTML(p.username)}
            <strong>${escapeHTML(p.username)}</strong>
            ${p.is_host ? "👑 HOST" : ""}
        </div>
    `).join("")}
</div>

                <h3>IN-GAME CHAT 💬</h3>

                <div id="impostorChatArea"></div>

                <input id="impostorMessage"
                    maxlength="500"
                    placeholder="Type your message..."
                    class="game-input">

                <button class="modal-option" onclick="sendImpostorMessage()">
                    SEND MESSAGE ↗
                </button>

                <div id="impostorHostControls"></div>
            </div>
        `;
    }

    const hostControls = document.getElementById("impostorHostControls");

if (hostControls) {
    hostControls.innerHTML = impostorPlayer.is_host
        ? `<button class="modal-action" onclick="openImpostorVoting()">
               OPEN VOTING ⚖️
           </button>`
        : `<p>Discuss with your friends. The host will open voting.</p>`;
}

    const chatArea = document.getElementById("impostorChatArea");
    if (!chatArea) return;

    const wasAtBottom = chatArea.scrollHeight -
        chatArea.scrollTop - chatArea.clientHeight < 50;

    if (!messages.length) {
        chatArea.innerHTML = `
            <p class="chat-empty">
                No chaos yet. Break the silence 👀
            </p>
        `;
        return;
    }

    chatArea.innerHTML = `
        <div id="impostorChat" class="impostor-chat">
            ${messages.map(m => {
                const isMine = m.player_id === impostorPlayer.player_id;
                const time = new Date(m.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                });

                return `
                    <div class="chat-message ${isMine ? "my-message" : "other-message"}">
                        <div class="chat-message-meta">
                            <strong>${isMine ? "You" : escapeHTML(m.username)}</strong>
                            <small>${time}</small>
                        </div>
                        <div class="chat-bubble">${escapeHTML(m.message)}</div>
                    </div>
                `;
            }).join("")}
        </div>
    `;

    const chat = document.getElementById("impostorChat");

    if (chat && (wasAtBottom || messages.length === 1)) {
        chat.scrollTop = chat.scrollHeight;
    }
}

async function sendImpostorMessage() {
    const input = document.getElementById("impostorMessage");
    const message = input.value.trim();

    if (!message) return;

    try {
        const { error } = await supabaseClient.rpc(
            "send_game_message",
            {
                p_room_code: impostorRoom,
                p_message: message
            }
        );

        if (error) throw error;

        input.value = "";
        await refreshImpostorRoom();

    } catch (error) {
        alert(error.message || "Message could not be sent.");
    }
}

async function openImpostorVoting() {
    try {
        const { error } = await supabaseClient.rpc(
            "open_game_voting",
            { p_room_code: impostorRoom }
        );

        if (error) throw error;

        await refreshImpostorRoom();

    } catch (error) {
        alert(error.message || "Could not open voting.");
    }
}

async function renderVoting(players, room, messages) {
    const content = document.getElementById("impostorRoomContent");
    if (!content) return;

    const { data: votes, error } = await supabaseClient
        .from("game_votes")
        .select("voter_id")
        .eq("room_id", room.id);

    if (error) {
        console.error("Could not load votes:", error.message);
        return;
    }

    const connectedPlayers = players.filter(p => p.is_connected);
    const votedPlayerIds = new Set(votes.map(v => v.voter_id));

    const totalVotes = votes.length;
    const totalPlayers = connectedPlayers.length;
    const hasVoted = votedPlayerIds.has(impostorPlayer.player_id);

    content.innerHTML = `
        <h3>⚖️ TIME TO VOTE</h3>

        <div class="result-box">
            <p>VOTING ENDS IN</p>
            <h2 id="impostorCountdown">1:00</h2>
        </div>

        <div class="result-box">
            <h3>${totalVotes}/${totalPlayers} PLAYERS HAVE VOTED</h3>
            <p>${hasVoted
                ? "VOTE SUBMITTED ✓"
                : "Your vote has not been submitted yet."}</p>
        </div>

        ${hasVoted
            ? `<p>Your vote is locked. Sit tight and wait for the results. 👀</p>`
            : `<p>Who do you think the impostor is?</p>`}

        <div class="result-box">
            ${players
                .filter(p => p.id !== impostorPlayer.player_id)
                .map(p => `
                    <div style="display:flex;align-items:center;gap:12px;margin:12px 0;">
                        ${getPlayerAvatarHTML(p.username, 38)}

                        <button class="modal-option"
                            style="flex:1;"
                            ${hasVoted ? "disabled" : ""}
                            onclick="castImpostorVote('${p.id}')">
                            ${hasVoted
                                ? "VOTE LOCKED 🔒"
                                : `VOTE FOR ${escapeHTML(p.username)}`}
                        </button>
                    </div>
                `).join("")}
        </div>

        <p>Each player gets ONE vote. No changes allowed.</p>
        <p>Voting closes automatically when everyone has voted or the timer expires.</p>
    `;
}

async function castImpostorVote(suspectId) {
    try {
        const { error } = await supabaseClient.rpc(
            "cast_game_vote",
            {
                p_room_code: impostorRoom,
                p_suspect_id: suspectId
            }
        );

        if (error) throw error;

        await refreshImpostorRoom();

    } catch (error) {
        alert(error.message || "Your vote could not be recorded.");
    }
}

async function checkImpostorResults() {
    try {
        const { data, error } = await supabaseClient.rpc(
            "get_game_results",
            { p_room_code: impostorRoom }
        );

        if (error) throw error;

        await refreshImpostorRoom();

    } catch (error) {
        alert(error.message || "Not everyone has voted yet.");
    }
}

async function renderFinishedRoom(players, room) {
    const content = document.getElementById("impostorRoomContent");
    if (!content) return;

    const { data, error } = await supabaseClient.rpc(
        "get_game_results",
        { p_room_code: impostorRoom }
    );

    if (error) {
        content.innerHTML = `<p>Game finished! Refresh to see the results.</p>`;
        return;
    }

    const result = Array.isArray(data) ? data[0] : data;

    content.innerHTML = `
        <h2>${result.impostor_caught
            ? "IMPOSTOR CAUGHT! 🎯"
            : "THE IMPOSTOR ESCAPED! 💀"}</h2>

        <div class="result-box">
            <h3>💀 THE IMPOSTOR</h3>

            <div style="display:flex;align-items:center;justify-content:center;gap:12px;margin:15px 0;">
                ${getPlayerAvatarHTML(result.impostor_username, 60)}
                <h3>${escapeHTML(result.impostor_username)}</h3>
            </div>

            <h3>🏆 ROUND RESULTS</h3>

            ${result.players.map(p => `
                <div style="display:flex;align-items:center;gap:12px;margin:14px 0;">
                    ${getPlayerAvatarHTML(p.username, 42)}

                    <div style="flex:1;">
                        <strong>${escapeHTML(p.username)}</strong>
                        <p>${p.votes_received} vote(s)
                        ${p.role === "impostor" ? "💀 IMPOSTOR" : "🟢 CIVILIAN"}</p>
                    </div>
                </div>
            `).join("")}
        </div>

        ${impostorPlayer.is_host ? `
            <button class="modal-action" onclick="startOnlineImpostor()">
                PLAY ANOTHER ROUND ↻
            </button>
        ` : `<p>Waiting for the host to start another round...</p>`}
    `;
}

function subscribeToImpostorRoom() {
    if (impostorChannel) {
        supabaseClient.removeChannel(impostorChannel);
    }

    impostorChannel = supabaseClient
        .channel("impostor-room-" + impostorRoom)
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "game_rooms"
        }, refreshImpostorRoom)
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "game_players"
        }, refreshImpostorRoom)
        .on("postgres_changes", {
            event: "INSERT",
            schema: "public",
            table: "game_messages"
        }, refreshImpostorRoom)
        .subscribe();
}


// DAILY CHALLENGE

const dailyChallenges = [
    {
        question: "Would you rather have your search history displayed publicly or have your thoughts read aloud for 24 hours?",
        options: ["SEARCH HISTORY 💀", "READ MY MIND 😭"],
        reactions: [
            "Your browser history has requested legal representation. 😂",
            "Your brain has officially requested privacy. 😭"
        ]
    },
    {
        question: "Would you rather accidentally send a screenshot to the person you're gossiping about or send a love message to your boss?",
        options: ["THE SCREENSHOT 💀", "THE LOVE MESSAGE 😭"],
        reactions: [
            "There is no recovering from that group chat incident. 😂",
            "HR would like to have a word with you. 💀"
        ]
    },
    {
        question: "Would you rather have no internet for a month or no music for a month?",
        options: ["NO INTERNET 📵", "NO MUSIC 🎧"],
        reactions: [
            "A month offline? You're about to discover nature. 😂",
            "Silence for 30 days? That's psychological warfare. 😭"
        ]
    },
    {
        question: "Would you rather your ex read your diary or your parents read your private messages?",
        options: ["EX READS DIARY 💀", "PARENTS READ CHATS 😭"],
        reactions: [
            "Your past has officially come back to haunt you. 😂",
            "Family meeting loading... 💀"
        ]
    },
    {
        question: "Would you rather be famous for something embarrassing or completely unknown despite being talented?",
        options: ["EMBARRASSING FAME 😂", "HIDDEN TALENT 🥲"],
        reactions: [
            "At least the internet knows your name. 😭",
            "The world is sleeping on greatness. 💀"
        ]
    }

        ,
    {
        question: "Would you rather be able to read minds or see 10 minutes into the future?",
        options: ["READ MINDS 🧠", "SEE THE FUTURE 🔮"],
        reactions: ["You really want to know what people think of you? Brave. 😂", "Ten minutes ahead? You'd never miss a red flag again. 💀"]
    },
    {
        question: "Would you rather lose all your photos or all your contacts?",
        options: ["LOSE PHOTOS 📸", "LOSE CONTACTS 📱"],
        reactions: ["Years of memories just vanished. That's painful. 😭", "Time to start making new friends. 😂"]
    },
    {
        question: "Would you rather always be 10 minutes late or always be 30 minutes early?",
        options: ["10 MINUTES LATE 🏃", "30 MINUTES EARLY ⏰"],
        reactions: ["Your apology message is probably already typed. 💀", "You'll become best friends with every waiting room. 😂"]
    },
    {
        question: "Would you rather have unlimited money but no free time or unlimited free time but little money?",
        options: ["RICH BUT BUSY 💰", "FREE BUT BROKE 🥲"],
        reactions: ["Congratulations. You're too busy to enjoy your wealth. 😭", "Peace of mind is priceless... but rent isn't. 💀"]
    },
    {
        question: "Would you rather accidentally like your ex's picture from five years ago or send them a voice note by mistake?",
        options: ["THE LIKE 💀", "THE VOICE NOTE 😭"],
        reactions: ["They know you've been investigating. Case closed. 😂", "Now you have to pretend your phone was hacked. 💀"]
    },
    {
        question: "Would you rather never use social media again or never watch movies and TV shows again?",
        options: ["NO SOCIAL MEDIA 📵", "NO MOVIES 🎬"],
        reactions: ["You might actually become productive. Scary. 😂", "What do you mean no more movie nights? 😭"]
    },
    {
        question: "Would you rather have a personal chef or a personal driver?",
        options: ["PERSONAL CHEF 🍳", "PERSONAL DRIVER 🚘"],
        reactions: ["You'll never have to ask what we're eating again. 😂", "Goodbye traffic stress. Hello luxury. 😎"]
    },
    {
        question: "Would you rather everyone hear your thoughts for one hour or see your entire camera roll?",
        options: ["READ MY THOUGHTS 🧠", "SEE MY CAMERA ROLL 📸"],
        reactions: ["Some thoughts should remain inside the building. 💀", "You better start deleting those screenshots. 😭"]
    },
    {
        question: "Would you rather be incredibly intelligent or incredibly attractive?",
        options: ["GENIUS 🧠", "STUNNING 😍"],
        reactions: ["You'll be solving problems nobody asked you to solve. 😂", "The mirror is about to become your best friend. 😭"]
    },
    {
        question: "Would you rather have your dream job with a terrible boss or an average job with an amazing boss?",
        options: ["DREAM JOB 😤", "AMAZING BOSS 🤝"],
        reactions: ["The dream is sweet until Monday morning. 💀", "Peace at work? That's a serious luxury. 😂"]
    },
    {
        question: "Would you rather never have to sleep or never have to eat?",
        options: ["NO SLEEP NEEDED 🌙", "NO FOOD NEEDED 🍔"],
        reactions: ["Imagine all that extra time. What would you even do? 😂", "But what about your favourite food? Unacceptable. 😭"]
    },
    {
        question: "Would you rather accidentally post a private message publicly or send a private photo to the wrong person?",
        options: ["PUBLIC MESSAGE 📢", "WRONG RECIPIENT 💀"],
        reactions: ["Delete button working overtime. 😂", "There is no coming back from this one. 😭"]
    },
    {
        question: "Would you rather be famous worldwide but disliked or unknown but genuinely loved by everyone around you?",
        options: ["WORLDWIDE FAME 🌍", "REAL LOVE ❤️"],
        reactions: ["Fame comes with a comment section. Good luck. 💀", "Small circle, big happiness. That's a win. ❤️"]
    },
    {
        question: "Would you rather know when you will die or know how you will die?",
        options: ["KNOW WHEN ⏳", "KNOW HOW 🔍"],
        reactions: ["Every birthday just got a lot more complicated. 😭", "Curiosity really is dangerous. 💀"]
    },
    {
        question: "Would you rather have a rewind button for your life or a pause button?",
        options: ["REWIND ⏪", "PAUSE ⏸️"],
        reactions: ["We all have a few moments we'd like to revisit. 😂", "Imagine pausing life whenever things get stressful. 😭"]
    },
    {
        question: "Would you rather be able to speak every language or play every musical instrument?",
        options: ["ALL LANGUAGES 🌍", "ALL INSTRUMENTS 🎸"],
        reactions: ["No subtitles, no translation apps. You're unstoppable. 😎", "Every room becomes your concert hall. 🎶"]
    },
    {
        question: "Would you rather have your dream house in the middle of nowhere or a small apartment in your favourite city?",
        options: ["DREAM HOUSE 🏡", "CITY APARTMENT 🌆"],
        reactions: ["Beautiful house. Who's coming over though? 😂", "Small space, big city energy. I get it. 😎"]
    },
    {
        question: "Would you rather have everyone know your biggest achievement or your biggest mistake?",
        options: ["BIGGEST ACHIEVEMENT 🏆", "BIGGEST MISTAKE 💀"],
        reactions: ["Let the world applaud you. You've earned it. 😎", "The internet never forgets. Good luck explaining. 😭"]
    },
    {
        question: "Would you rather get $1 million today or $10,000 every month for the rest of your life?",
        options: ["$1 MILLION NOW 💰", "$10K EVERY MONTH 📅"],
        reactions: ["Big money, big decisions. Don't blow it. 😂", "Financial stability has entered the chat. 😎"]
    },
    {
        question: "Would you rather have a terrible haircut for a year or wear the same outfit every day for a year?",
        options: ["BAD HAIRCUT 💈", "SAME OUTFIT 👕"],
        reactions: ["Hats are about to become your personality. 😭", "At least you'll never waste time choosing clothes. 😂"]
    },
    {
        question: "Would you rather have your phone battery always at 5% or painfully slow internet forever?",
        options: ["5% BATTERY 🔋", "SLOW INTERNET 🐌"],
        reactions: ["You're living life on the edge. Literally. 💀", "Loading... loading... loading... 😭"]
    },
    {
        question: "Would you rather be able to teleport anywhere or travel through time?",
        options: ["TELEPORT 🚀", "TIME TRAVEL ⏳"],
        reactions: ["No more airports. You're winning. 😂", "Past, present and future? Dangerous power. 💀"]
    },
    {
        question: "Would you rather have a partner who is extremely romantic but broke or financially stable but not romantic?",
        options: ["ROMANTIC BUT BROKE ❤️", "RICH BUT NOT ROMANTIC 💰"],
        reactions: ["Love is beautiful. But who is paying the bills? 😂", "At least the lights will stay on. 😭"]
    },
    {
        question: "Would you rather accidentally call your teacher or boss 'Mum' or accidentally call your parents by their first names?",
        options: ["CALL BOSS MUM 😭", "CALL PARENTS BY NAME 💀"],
        reactions: ["That meeting just became very awkward. 😂", "Your parents are definitely asking questions. 💀"]
    },
    {
        question: "Would you rather have unlimited free travel or unlimited free shopping?",
        options: ["FREE TRAVEL ✈️", "FREE SHOPPING 🛍️"],
        reactions: ["Your passport is about to need its own passport. 😂", "Your wardrobe has officially run out of space. 😭"]
    },
    {
        question: "Would you rather be the funniest person in every room or the smartest person in every room?",
        options: ["FUNNIEST 😂", "SMARTEST 🧠"],
        reactions: ["You'll never run out of jokes or friends. 😂", "You already know the answer before the question ends. 💀"]
    },
    {
        question: "Would you rather have your search history read by your family or your friends?",
        options: ["FAMILY 👨‍👩‍👧", "FRIENDS 🫂"],
        reactions: ["The family group chat will never recover. 😭", "Your friends are about to learn too much. 💀"]
    },
    {
        question: "Would you rather never experience heartbreak or never experience failure?",
        options: ["NO HEARTBREAK ❤️", "NO FAILURE 🏆"],
        reactions: ["Protecting your peace. I respect it. 🥹", "Imagine how unstoppable you'd become. 😎"]
    },
    {
        question: "Would you rather have a rewind button for every conversation or an undo button for every text?",
        options: ["REWIND CONVERSATIONS 🔄", "UNDO TEXTS 📩"],
        reactions: ["Finally, a chance to think before speaking. 😂", "The accidental message crisis is over. 😭"]
    },
    {
        question: "Would you rather live without music or live without the internet?",
        options: ["NO MUSIC 🎧", "NO INTERNET 🌐"],
        reactions: ["Life just lost its soundtrack. That's tragic. 😭", "Offline life? You're about to touch grass. 😂"]
    },
    {
        question: "Would you rather have your camera roll leaked or your search history read aloud?",
        options: ["CAMERA ROLL 📸", "SEARCH HISTORY 💀"],
        reactions: ["Your camera roll has officially entered the group chat. 😂", "Your search history needs a lawyer. 💀"]
    },
    {
        question: "Would you rather lose your phone for a week or lose your wallet for a week?",
        options: ["LOSE MY PHONE 📱", "LOSE MY WALLET 💸"],
        reactions: ["No phone? Your social life is officially on pause. 😭", "Your finances are about to enter survival mode. 💀"]
    },
    {
        question: "Would you rather send a risky text to your crush or accidentally like their old photo?",
        options: ["SEND THE TEXT 💌", "LIKE THE OLD PHOTO 👀"],
        reactions: ["At least you had the courage. We respect it. 😂", "They know you've been investigating. 💀"]
    },
    {
        question: "Would you rather live without music or live without the internet?",
        options: ["NO MUSIC 🎧", "NO INTERNET 🌐"],
        reactions: ["Life just lost its soundtrack. That's tragic. 😭", "Offline life? You're about to touch grass. 😂"]
    },
    {
        question: "Would you rather have your parents read your DMs or your boss read your group chats?",
        options: ["PARENTS READ MY DMs 😭", "BOSS READS MY GROUP CHATS 💀"],
        reactions: ["Family meeting incoming. Start explaining. 😂", "HR would like to have a word with you. 😭"]
    },
    {
        question: "Would you rather accidentally send a screenshot to the person you're gossiping about or send a love message to your boss?",
        options: ["SEND THE SCREENSHOT 📸", "TEXT MY BOSS ❤️"],
        reactions: ["Pack your bags. The friendship is over. 💀", "Your next performance review will be interesting. 😂"]
    },
    {
        question: "Would you rather have unlimited money but no friends or unlimited friends but always be broke?",
        options: ["RICH AND LONELY 💰", "BROKE WITH FRIENDS 🫂"],
        reactions: ["At least your bank account won't disappoint you. 😂", "Your friends are about to start a contribution group. 😭"]
    },
    {
        question: "Would you rather have your ex choose your next partner or your parents choose your next partner?",
        options: ["LET MY EX CHOOSE 💀", "LET MY PARENTS CHOOSE 😭"],
        reactions: ["Your ex knows exactly what chaos looks like. 😂", "Hope your parents understand your type. 😭"]
    },
    {
        question: "Would you rather never be able to lie again or always know when someone is lying?",
        options: ["I CAN NEVER LIE 🤐", "I ALWAYS KNOW 👀"],
        reactions: ["Your honesty is about to ruin some friendships. 💀", "Trust issues just became a superpower. 😂"]
    },
    {
        question: "Would you rather have your crush see your drafts or your parents see your memes folder?",
        options: ["CRUSH SEES MY DRAFTS 💌", "PARENTS SEE MY MEMES 😂"],
        reactions: ["Delete everything. RIGHT NOW. 😭", "Prepare to explain the internet to your parents. 💀"]
    },
    {
        question: "Would you rather be stuck in traffic with your ex or stuck in a lift with your strictest teacher?",
        options: ["TRAFFIC WITH MY EX 🚗", "LIFT WITH MY TEACHER 🧑‍🏫"],
        reactions: ["That's one painfully long road trip. 😂", "Stand straight. You're still in class. 💀"]
    },
    {
        question: "Would you rather accidentally post an embarrassing photo or send an embarrassing voice note to your work group?",
        options: ["POST THE PHOTO 📸", "SEND THE VOICE NOTE 🎙️"],
        reactions: ["Your followers will never let you forget this. 😭", "Monday's meeting is going to be awkward. 💀"]
    },
    {
        question: "Would you rather have no phone battery for a day or no electricity for a week?",
        options: ["NO PHONE BATTERY 🔋", "NO ELECTRICITY ⚡"],
        reactions: ["You've been disconnected from civilisation. 😭", "Time to become best friends with your generator. 💀"]
    },
    {
        question: "Would you rather have your search history displayed on a billboard or your private messages printed in a newspaper?",
        options: ["BILLBOARD 🔍", "NEWSPAPER 📰"],
        reactions: ["The entire city is about to know your business. 💀", "Tomorrow's headline is going to be personal. 😭"]
    },
    {
        question: "Would you rather always arrive 30 minutes early or always arrive 15 minutes late?",
        options: ["ALWAYS EARLY ⏰", "ALWAYS LATE 🏃"],
        reactions: ["You've spent half your life waiting. 😂", "Your apologies are probably pre-written. 😭"]
    },
    {
        question: "Would you rather accidentally call your teacher Mum or call your boss Dad?",
        options: ["CALL TEACHER MUM 😭", "CALL BOSS DAD 💀"],
        reactions: ["The whole class heard that. 😂", "Your promotion is now in danger. 😭"]
    },
    {
        question: "Would you rather have everyone hear your thoughts for one hour or see your dreams every morning?",
        options: ["HEAR MY THOUGHTS 🧠", "SEE MY DREAMS 😭"],
        reactions: ["Your brain needs a privacy setting immediately. 💀", "Your dreams are getting a public screening. 😂"]
    },
    {
        question: "Would you rather give up social media or give up streaming platforms?",
        options: ["NO SOCIAL MEDIA 📵", "NO NETFLIX OR STREAMING 🎬"],
        reactions: ["The internet will have to survive without your presence. 😭", "Your watchlist is mourning your departure. 💀"]
    },
    {
        question: "Would you rather eat your favourite food every day or never eat it again?",
        options: ["EVERY SINGLE DAY 🍔", "NEVER AGAIN 💔"],
        reactions: ["Your taste buds clearly have no ambition. 😂", "That's a breakup with food. We're sorry. 😭"]
    },
    {
        question: "Would you rather have a personal chef or a personal driver?",
        options: ["PERSONAL CHEF 👨‍🍳", "PERSONAL DRIVER 🚘"],
        reactions: ["You'll never touch a cooking pot again. 😎", "Traffic is officially someone else's problem. 😂"]
    },
    {
        question: "Would you rather be rich but completely anonymous or famous but only moderately wealthy?",
        options: ["RICH AND ANONYMOUS 💰", "FAMOUS AND COMFORTABLE 🌟"],
        reactions: ["Quiet money. Excellent decision. 😎", "At least the paparazzi know your name. 😂"]
    },
    {
        question: "Would you rather have a laugh that sounds like a car alarm or a sneeze that sounds like a trumpet?",
        options: ["CAR ALARM LAUGH 🚨", "TRUMPET SNEEZE 🎺"],
        reactions: ["Everyone will know when you're happy. 😂", "Bless you. The entire neighbourhood heard that. 😭"]
    },
    {
        question: "Would you rather always have 1% battery or painfully slow internet?",
        options: ["1% BATTERY 🔋", "SLOW INTERNET 🐌"],
        reactions: ["Your phone is living on borrowed time. 💀", "Even loading a meme requires patience. 😭"]
    },
    {
        question: "Would you rather have your ex narrate your dating life or your sibling narrate your search history?",
        options: ["EX NARRATES MY DATING LIFE 💔", "SIBLING NARRATES MY SEARCH HISTORY 💀"],
        reactions: ["Your love life is now a documentary. 😂", "Your sibling knows WAY too much. 😭"]
    },
    {
        question: "Would you rather be unable to use emojis or only communicate using emojis?",
        options: ["NO EMOJIS 🚫", "EMOJIS ONLY 😂"],
        reactions: ["Your messages are about to look emotionally unavailable. 😭", "Good luck explaining anything with 😂🔥🥲."]
    },
    {
        question: "Would you rather have a roommate who is extremely messy or one who is obsessively tidy?",
        options: ["EXTREMELY MESSY 🗑️", "OBSESSIVELY TIDY 🧹"],
        reactions: ["The floor is now your roommate's wardrobe. 💀", "You can't even leave one cup outside. 😭"]
    },
    {
        question: "Would you rather have your worst photo become your profile picture for a year or your worst voice note become your ringtone?",
        options: ["WORST PHOTO 📸", "WORST VOICE NOTE 🎙️"],
        reactions: ["Your reputation is finished. 💀", "Every phone call is now an announcement. 😂"]
    },
    {
        question: "Would you rather always speak your mind or always know what everyone thinks of you?",
        options: ["SPEAK MY MIND 🗣️", "READ EVERYONE'S MIND 🧠"],
        reactions: ["Your filter has officially resigned. 😂", "Peace of mind is no longer available. 💀"]
    },
    {
        question: "Would you rather have a rewind button for awkward moments or a pause button for stressful moments?",
        options: ["REWIND AWKWARD MOMENTS ⏪", "PAUSE STRESSFUL MOMENTS ⏸️"],
        reactions: ["You need a second take on life. 😭", "Finally, a break from reality. 😂"]
    },
    {
        question: "Would you rather teleport only to places you've visited or fly at walking speed?",
        options: ["TELEPORT 🌀", "FLY SLOWLY 🪽"],
        reactions: ["Travel expenses have left the chat. 😎", "You're basically a very slow bird. 😂"]
    },
    {
        question: "Would you rather live in a tiny house in a perfect location or a huge house far from everything?",
        options: ["TINY HOUSE, PERFECT LOCATION 🏡", "HUGE HOUSE, REMOTE LOCATION 🏰"],
        reactions: ["Location is everything. You understand the assignment. 😎", "Enjoy your mansion and your three-hour commute. 💀"]
    },
    {
        question: "Would you rather never have to queue again or never have to do laundry again?",
        options: ["NEVER QUEUE AGAIN 🚶", "NEVER DO LAUNDRY AGAIN 👕"],
        reactions: ["You've discovered the real luxury. 😂", "Your washing machine just lost its job. 😭"]
    },
    {
        question: "Would you rather have a phone that never needs charging or a laptop that never crashes?",
        options: ["ENDLESS PHONE BATTERY 🔋", "CRASH-PROOF LAPTOP 💻"],
        reactions: ["Battery anxiety is officially over. 😎", "Every computer user's biggest dream. 😂"]
    },
    {
        question: "Would you rather be known as brutally honest or mysteriously unpredictable?",
        options: ["BRUTALLY HONEST 🗣️", "MYSTERIOUSLY UNPREDICTABLE 🕶️"],
        reactions: ["Your friends are not ready for the truth. 💀", "Nobody knows what you're planning. 😂"]
    },
    {
        question: "Would you rather have your funniest thought appear as a notification or your last five searches appear on a billboard?",
        options: ["FUNNY THOUGHT NOTIFICATION 💭", "SEARCHES ON A BILLBOARD 🔍"],
        reactions: ["Your brain has become a public broadcaster. 😂", "Please tell us you've cleared your history. 💀"]
    },
    {
        question: "Would you rather date someone who talks nonstop or someone who barely speaks?",
        options: ["NONSTOP TALKER 🗣️", "SILENT DATE 🤐"],
        reactions: ["You came for dinner, not a podcast. 😂", "Are we dating or observing wildlife? 😭"]
    },
    {
        question: "Would you rather have your dream job with a long commute or a decent job five minutes away?",
        options: ["DREAM JOB, LONG COMMUTE 🚗", "DECENT JOB, NEARBY 🏢"],
        reactions: ["Your alarm clock is about to suffer. 💀", "Work-life balance just entered the chat. 😎"]
    },
    {
        question: "Would you rather speak every language or play every musical instrument?",
        options: ["SPEAK EVERY LANGUAGE 🌍", "PLAY EVERY INSTRUMENT 🎸"],
        reactions: ["The whole world is now your conversation. 🌍", "Your one-person band is going global. 🎶"]
    },
    {
        question: "Would you rather have every meal slightly too salty or every drink slightly warm?",
        options: ["SALTY MEALS 🧂", "WARM DRINKS 🥤"],
        reactions: ["The chef has a personal issue with you. 😭", "Ice has officially become your best friend. 💀"]
    },
    {
        question: "Would you rather have a public argument go viral or a private argument accidentally become public?",
        options: ["PUBLIC ARGUMENT GOES VIRAL 📢", "PRIVATE ARGUMENT GETS LEAKED 📱"],
        reactions: ["Congratulations, you're trending for the wrong reason. 💀", "Privacy has officially left the building. 😭"]
    },
    {
        question: "Would you rather always forget names or always forget faces?",
        options: ["FORGET NAMES 🤔", "FORGET FACES 😭"],
        reactions: ["Hello, you... my friend... what's your name again? 😂", "You keep introducing yourself to the same people. 💀"]
    },
    {
        question: "Would you rather be everyone's emergency contact or nobody's first call?",
        options: ["EVERYONE'S EMERGENCY CONTACT 📞", "NOBODY'S FIRST CALL 🥲"],
        reactions: ["You're basically the national help desk. 😭", "Your phone is enjoying the peace. 💀"]
    },
    {
        question: "Would you rather wear formal clothes every day or pyjamas every day?",
        options: ["FORMAL CLOTHES 👔", "PYJAMAS 🛌"],
        reactions: ["Even your Sundays are corporate. 😂", "Business meeting in bedtime mode. 😎"]
    },
    {
        question: "Would you rather have autocorrect change every message or have every message read aloud before sending?",
        options: ["AUTOCORRECT CHAOS 📱", "READ ALOUD BEFORE SENDING 🔊"],
        reactions: ["Your keyboard has become your enemy. 💀", "Imagine sending a message in public. 😭"]
    },
    {
        question: "Would you rather see ten minutes into the future or erase one embarrassing memory every day?",
        options: ["SEE THE FUTURE 🔮", "ERASE EMBARRASSING MEMORIES 🧽"],
        reactions: ["Spoilers for your own life? Interesting. 👀", "Your brain is getting a daily cleanup. 😂"]
    },
    {
        question: "Would you rather always get the best seat but arrive last or arrive first but get the worst seat?",
        options: ["BEST SEAT, ARRIVE LATE 🪑", "WORST SEAT, ARRIVE EARLY ⏰"],
        reactions: ["Main character timing. 😎", "You came early to suffer. 😂"]
    },
    {
        question: "Would you rather have your friends plan every holiday or your family plan every weekend?",
        options: ["FRIENDS PLAN HOLIDAYS ✈️", "FAMILY PLANS WEEKENDS 🏡"],
        reactions: ["Prepare for a very unpredictable itinerary. 😂", "Your weekends are no longer yours. 💀"]
    },
    {
        question: "Would you rather be famous online but awkward in person or charismatic in person but invisible online?",
        options: ["FAMOUS BUT AWKWARD 🌟", "CHARISMATIC BUT INVISIBLE 👤"],
        reactions: ["Your online personality needs a manager. 😂", "Real-life aura, zero followers. 😎"]
    },
    {
        question: "Would you rather only watch films you've already seen or only listen to songs you've never heard?",
        options: ["REWATCH OLD FILMS 🎬", "NEW MUSIC ONLY 🎧"],
        reactions: ["You already know every plot twist. 😂", "Your playlist is a mystery box. 🎶"]
    },
    {
        question: "Would you rather have a laugh track follow you everywhere or dramatic background music follow you everywhere?",
        options: ["LAUGH TRACK 😂", "DRAMATIC SOUNDTRACK 🎬"],
        reactions: ["Every small mistake is now a sitcom. 😂", "Walking to the fridge feels like a movie. 🎬"]
    },
    {
        question: "Would you rather explain every joke or have every joke explained to you?",
        options: ["EXPLAIN EVERY JOKE 🗣️", "HEAR EVERY EXPLANATION 🤓"],
        reactions: ["Your comedy career is in danger. 😭", "The punchline now comes with a full lecture. 💀"]
    },
    {
        question: "Would you rather get free groceries for life or free electricity for life?",
        options: ["FREE GROCERIES 🛒", "FREE ELECTRICITY ⚡"],
        reactions: ["Your fridge is about to be very happy. 😎", "Electricity bills can no longer threaten you. 😂"]
    },
    {
        question: "Would you rather have a wardrobe that chooses your clothes or meals that choose themselves?",
        options: ["AUTOMATIC OUTFITS 👕", "AUTOMATIC MEALS 🍲"],
        reactions: ["Fashion decisions are no longer your problem. 😎", "Your stomach has hired a personal assistant. 😂"]
    },
    {
        question: "Would you rather have your pet understand every word or understand everything your pet says?",
        options: ["MY PET UNDERSTANDS ME 🐶", "I UNDERSTAND MY PET 🐱"],
        reactions: ["Your pet is about to hear some explanations. 😂", "Finally, the mystery of the midnight barking. 🐾"]
    },
    {
        question: "Would you rather fix any technology problem or solve any maths problem?",
        options: ["FIX ANY TECH PROBLEM 💻", "SOLVE ANY MATHS PROBLEM ➗"],
        reactions: ["Every family member will call you for help. 💀", "Exams just became a warm-up. 😎"]
    },
    {
        question: "Would you rather have your internet go down during a meeting or your power go out during a presentation?",
        options: ["INTERNET OUTAGE 🌐", "POWER OUTAGE ⚡"],
        reactions: ["You're now frozen on everyone's screen. 😭", "The presentation has entered darkness. 💀"]
    },
    {
        question: "Would you rather always have perfect hair or perfect skin?",
        options: ["PERFECT HAIR 💇", "PERFECT SKIN ✨"],
        reactions: ["Your barber is now your most important contact. 😎", "Your skincare routine is officially undefeated. ✨"]
    },
    {
        question: "Would you rather always pick the restaurant or never choose where to eat?",
        options: ["I PICK THE RESTAURANT 🍽️", "I NEVER HAVE TO CHOOSE 🤷"],
        reactions: ["If the food is bad, it's on you. 😂", "You have achieved decision-making freedom. 😭"]
    },
    {
        question: "Would you rather have a surprise party every birthday or plan every detail yourself?",
        options: ["SURPRISE PARTY 🎉", "PLAN IT MYSELF 📝"],
        reactions: ["You enjoy chaos and suspicious decorations. 😂", "Control freak, but make it festive. 😭"]
    },
    {
        question: "Would you rather get a brutally honest review of your personality or your fashion?",
        options: ["PERSONALITY REVIEW 🧠", "FASHION REVIEW 👗"],
        reactions: ["That feedback might need a recovery day. 💀", "Your wardrobe is going to court. 😂"]
    },
    {
        question: "Would you rather eat without gaining weight or sleep four hours and feel fully rested?",
        options: ["EAT WITHOUT GAINING WEIGHT 🍕", "FOUR HOURS OF PERFECT SLEEP 😴"],
        reactions: ["Your snacks are celebrating. 😭", "You've unlocked extra hours in the day. 😎"]
    },
    {
        question: "Would you rather have a personal assistant for errands or a personal tutor for every skill?",
        options: ["PERSONAL ASSISTANT 🧑‍💼", "PERSONAL TUTOR 📚"],
        reactions: ["Your to-do list just got unemployed. 😂", "You're about to become dangerously talented. 😎"]
    },
    {
        question: "Would you rather be trapped in a group chat that never ends or a meeting that never ends?",
        options: ["ENDLESS GROUP CHAT 📱", "ENDLESS MEETING 🪑"],
        reactions: ["Mute is your only hope. 💀", "The agenda has no final page. 😭"]
    },
    {
        question: "Would you rather only send messages in rhyme or only speak in questions?",
        options: ["RHYME EVERY MESSAGE 🎤", "SPEAK ONLY IN QUESTIONS ❓"],
        reactions: ["Your texts are now poetry. 😂", "Are you okay? Why are you like this? 😭"]
    },
    {
        question: "Would you rather make anyone laugh or instantly calm anyone down?",
        options: ["MAKE ANYONE LAUGH 😂", "CALM ANYONE DOWN 🧘"],
        reactions: ["The official mood lifter has arrived. 😂", "Human emergency services. 😎"]
    },
    {
        question: "Would you rather always know when someone is lying or when someone is hiding a surprise?",
        options: ["SPOT EVERY LIE 👀", "SPOT EVERY SURPRISE 🎁"],
        reactions: ["Nobody can deceive you again. 👀", "Goodbye birthday surprises. 😂"]
    },
    {
        question: "Would you rather sing your order at restaurants or dance before entering shops?",
        options: ["SING MY ORDER 🎤", "DANCE TO ENTER 💃"],
        reactions: ["The waiter is not ready for your vocals. 😂", "Shopping has become a talent show. 😭"]
    },
    {
        question: "Would you rather get a million followers overnight or make one genuine lifelong friend?",
        options: ["ONE MILLION FOLLOWERS 📱", "ONE LIFELONG FRIEND ❤️"],
        reactions: ["Your notifications will never recover. 💀", "That's a friendship worth more than likes. ❤️"]
    },
    {
        question: "Would you rather have a robot do your chores or attend boring meetings for you?",
        options: ["ROBOT DOES MY CHORES 🤖", "ROBOT ATTENDS MY MEETINGS 🪑"],
        reactions: ["Your house has never looked better. 😎", "The robot deserves a promotion. 😂"]
    },
    {
        question: "Would you rather always have the perfect comeback five minutes late or the perfect response immediately?",
        options: ["LATE PERFECT COMEBACK ⏰", "INSTANT PERFECT RESPONSE ⚡"],
        reactions: ["The argument ended, but you won in the shower. 😭", "You're dangerously quick with it. 😂"]
    },
    {
        question: "Would you rather revisit one day from your past or preview one day from your future?",
        options: ["REVISIT THE PAST 🕰️", "PREVIEW THE FUTURE 🔮"],
        reactions: ["Nostalgia has entered the chat. 🥹", "Spoilers for your own life? Interesting. 👀"]
    },
    {
        question: "Would you rather have a personal photographer everywhere or a personal hype person everywhere?",
        options: ["PERSONAL PHOTOGRAPHER 📸", "PERSONAL HYPE PERSON 📣"],
        reactions: ["Every random Tuesday is now a photoshoot. 😂", "Your confidence has its own soundtrack. 😎"]
    },
    {
        question: "Would you rather never have to explain yourself or always be understood correctly?",
        options: ["NEVER EXPLAIN MYSELF 🤐", "ALWAYS BE UNDERSTOOD ❤️"],
        reactions: ["Silence has never been this powerful. 😎", "Misunderstandings have officially retired. 😂"]
    },
    {
        question: "Would you rather accidentally wave back at someone who wasn't waving at you or call someone by the wrong name?",
        options: ["FAKE WAVE 👋", "WRONG NAME 😭"],
        reactions: ["Just pretend you were stretching. We've all been there. 😂", "The correction is going to haunt you all day. 💀"]
    },
    {
        question: "Would you rather have unlimited free flights or unlimited free hotel stays?",
        options: ["FREE FLIGHTS ✈️", "FREE HOTELS 🏨"],
        reactions: ["Your passport is about to need a vacation. 😎", "Five-star living without the five-star bill. 😂"]
    },
    {
        question: "Would you rather accidentally walk into the wrong wedding or the wrong funeral?",
        options: ["WRONG WEDDING 💍", "WRONG FUNERAL 🥲"],
        reactions: ["At least there's food and music. Just blend in. 😭", "There is absolutely no graceful way to leave this one. 💀"]
    },
    {
        question: "Would you rather have your phone automatically post your thoughts or automatically send your dreams to your contacts?",
        options: ["POST MY THOUGHTS 🧠", "SEND MY DREAMS 🌙"],
        reactions: ["Your followers are about to witness unfiltered chaos. 😂", "Somebody is waking up to the strangest message ever. 💀"]
    },
    {
        question: "Would you rather never experience bad weather or never experience traffic?",
        options: ["PERFECT WEATHER ☀️", "NO TRAFFIC 🚗"],
        reactions: ["Every day is a holiday in your world. 😎", "You've just solved one of humanity's greatest problems. 😭"]
    },
    {
        question: "Would you rather have to dance whenever you hear music or sing whenever someone says your name?",
        options: ["DANCE ON EVERY BEAT 💃", "SING MY NAME 🎤"],
        reactions: ["You cannot enter a club without becoming the entertainment. 😂", "Your introduction is now a full concert. 🎶"]
    },
    {
        question: "Would you rather have a fridge that restocks itself or a wardrobe that buys you new clothes?",
        options: ["SELF-RESTOCKING FRIDGE 🥶", "SELF-SHOPPING WARDROBE 👗"],
        reactions: ["Midnight cravings have officially been defeated. 😎", "Your fashion budget has left the group chat. 😂"]
    },
    {
        question: "Would you rather be able to talk to animals or understand every human language?",
        options: ["TALK TO ANIMALS 🐘", "UNDERSTAND EVERY LANGUAGE 🌍"],
        reactions: ["The neighbourhood dogs are about to spill secrets. 😂", "No more awkward language barriers. 😎"]
    },
    {
        question: "Would you rather have a permanently messy bedroom or a permanently messy phone gallery?",
        options: ["MESSY BEDROOM 🛏️", "MESSY GALLERY 📱"],
        reactions: ["Your floor is now a storage facility. 💀", "Finding one photo will require an archaeological expedition. 😂"]
    },
    {
        question: "Would you rather have to tell the truth during every argument or never be allowed to defend yourself?",
        options: ["ALWAYS TELL THE TRUTH 🗣️", "NEVER DEFEND MYSELF 🤐"],
        reactions: ["Some people are not ready for your honesty. 😭", "You're going to need a very strong poker face. 💀"]
    },
    {
        question: "Would you rather have free food at every restaurant or free clothes at every store?",
        options: ["FREE RESTAURANT FOOD 🍕", "FREE CLOTHES 👕"],
        reactions: ["Your appetite has officially become an investment. 😂", "Your wardrobe is about to need its own apartment. 😎"]
    },
    {
        question: "Would you rather be able to instantly learn any skill or instantly forget any bad memory?",
        options: ["LEARN ANY SKILL 🧠", "DELETE BAD MEMORIES 🧽"],
        reactions: ["You could become a genius by lunchtime. 😎", "Your brain just got a factory reset. 😂"]
    },
    {
        question: "Would you rather have a very loud stomach or extremely loud footsteps?",
        options: ["LOUD STOMACH 🫃", "LOUD FOOTSTEPS 👣"],
        reactions: ["Your stomach is announcing its hunger to the entire room. 😭", "Nobody needs to check who's coming. They can hear you. 💀"]
    },
    {
        question: "Would you rather never have to wash dishes or never have to clean the bathroom?",
        options: ["NO MORE DISHES 🍽️", "NO MORE BATHROOM CLEANING 🚽"],
        reactions: ["The kitchen sink has lost its biggest enemy. 😂", "You've escaped one of adulthood's worst assignments. 😭"]
    },
    {
        question: "Would you rather have your favourite celebrity as your neighbour or your best friend?",
        options: ["CELEBRITY NEIGHBOUR 🏡", "CELEBRITY BEST FRIEND 🤝"],
        reactions: ["Imagine casual greetings with someone famous. 😎", "Your group chat just became internationally relevant. 😂"]
    },
    {
        question: "Would you rather have to wear the same outfit for a month or eat the same meal for a month?",
        options: ["SAME OUTFIT 👕", "SAME MEAL 🍛"],
        reactions: ["Fashion has officially entered survival mode. 💀", "Your taste buds are filing a formal complaint. 😭"]
    },
    {
        question: "Would you rather accidentally reveal a surprise party or accidentally reveal a friend's secret?",
        options: ["RUIN THE SURPRISE 🎉", "REVEAL THE SECRET 🤐"],
        reactions: ["You just spoiled the cake before it arrived. 😂", "That friendship is going to need a serious conversation. 💀"]
    },
    {
        question: "Would you rather have unlimited data but slow speed or limited data with extremely fast speed?",
        options: ["UNLIMITED SLOW DATA 🐌", "LIMITED FAST DATA ⚡"],
        reactions: ["You have all the data in the world and none of the patience. 😭", "Better make every megabyte count. 😂"]
    },
    {
        question: "Would you rather be the funniest person in every room or the smartest person in every room?",
        options: ["FUNNIEST PERSON 😂", "SMARTEST PERSON 🧠"],
        reactions: ["People will remember you, even if they forget the joke. 😎", "You'll have answers nobody asked for. 😂"]
    },
    {
        question: "Would you rather have a personal gym in your house or a personal cinema in your house?",
        options: ["PRIVATE GYM 🏋️", "PRIVATE CINEMA 🍿"],
        reactions: ["Your fitness era has no excuses now. 😭", "Movie nights just became a luxury experience. 😎"]
    },
    {
        question: "Would you rather have to wear sunglasses indoors forever or wear gloves outdoors forever?",
        options: ["INDOOR SUNGLASSES 🕶️", "OUTDOOR GLOVES 🧤"],
        reactions: ["Mysterious main character energy. 😂", "Every handshake is now a winter experience. 💀"]
    },
    {
        question: "Would you rather be able to pause time for ten seconds or rewind time for ten seconds?",
        options: ["PAUSE TIME ⏸️", "REWIND TIME ⏪"],
        reactions: ["Ten seconds of absolute control. Use it wisely. 👀", "Ten seconds to undo your latest nonsense. 😂"]
    },
    {
        question: "Would you rather have a guaranteed successful business or a guaranteed successful career?",
        options: ["SUCCESSFUL BUSINESS 📈", "SUCCESSFUL CAREER 💼"],
        reactions: ["CEO mode activated. Don't forget us when you're rich. 😎", "Your LinkedIn profile is about to look dangerous. 😂"]
    },
    {
        question: "Would you rather never have to sleep or never have to eat?",
        options: ["NEVER SLEEP 😳", "NEVER EAT 🍽️"],
        reactions: ["Imagine all those extra hours. What will you do with them? 😂", "You've just lost one of life's greatest pleasures. 😭"]
    },
    {
        question: "Would you rather have a voice that everyone finds attractive or a face that everyone finds attractive?",
        options: ["ATTRACTIVE VOICE 🎙️", "ATTRACTIVE FACE 😍"],
        reactions: ["Phone calls are about to become your speciality. 😎", "The camera loves you and it shows. 😂"]
    },
    {
        question: "Would you rather have to explain every purchase to your partner or share your entire browsing history?",
        options: ["EXPLAIN EVERY PURCHASE 💳", "SHARE BROWSING HISTORY 🔍"],
        reactions: ["Even that snack needs a financial report now. 😭", "There's no amount of explaining that can save you. 💀"]
    },
    {
        question: "Would you rather live next door to a noisy musician or a neighbour who constantly renovates?",
        options: ["NOISY MUSICIAN 🎸", "CONSTANT RENOVATIONS 🔨"],
        reactions: ["Your house has free concerts whether you like it or not. 😂", "That drilling sound is now part of your personality. 😭"]
    },
    {
        question: "Would you rather have the ability to find anything you've lost or never lose anything again?",
        options: ["FIND LOST THINGS 🔎", "NEVER LOSE THINGS 🧠"],
        reactions: ["You're about to become everyone's missing-item detective. 😂", "Your keys and wallet can finally live in peace. 😎"]
    },
    {
        question: "Would you rather have to wear your school uniform every weekend or your work clothes every holiday?",
        options: ["SCHOOL UNIFORM 🎒", "WORK CLOTHES 💼"],
        reactions: ["Your weekend has become an unexpected school reunion. 😭", "Even your holidays are reporting for duty. 💀"]
    },
    {
        question: "Would you rather be able to eat anything without getting sick or drink anything without getting drunk?",
        options: ["EAT ANYTHING 🍔", "DRINK ANYTHING 🥤"],
        reactions: ["Your stomach has officially become indestructible. 😂", "Your friends will never beat you in a drinking challenge. 😭"]
    },
    {
        question: "Would you rather always have perfect timing or always have perfect luck?",
        options: ["PERFECT TIMING ⏰", "PERFECT LUCK 🍀"],
        reactions: ["You always arrive exactly when you're needed. 😎", "Life is basically giving you cheat codes. 😂"]
    },
    {
        question: "Would you rather have to narrate everything you do or have someone narrate your life?",
        options: ["I NARRATE MY LIFE 🎙️", "SOMEONE NARRATES MY LIFE 📖"],
        reactions: ["Your daily routine is now a documentary. 😂", "Imagine hearing a narrator judge your decisions. 💀"]
    },
    {
        question: "Would you rather have a house with no windows or a house with no doors?",
        options: ["NO WINDOWS 🪟", "NO DOORS 🚪"],
        reactions: ["Natural light has officially abandoned you. 😭", "Getting in and out is about to become a major issue. 💀"]
    },
    {
        question: "Would you rather have your phone autocorrect every name incorrectly or every number incorrectly?",
        options: ["WRONG NAMES 📛", "WRONG NUMBERS 🔢"],
        reactions: ["Your contacts are about to become unrecognisable. 😂", "Your calculator and bank app are now dangerous. 💀"]
    },
    {
        question: "Would you rather always know the right thing to say or always know the right thing to do?",
        options: ["RIGHT WORDS 🗣️", "RIGHT ACTIONS 🎯"],
        reactions: ["You'll never be lost for words again. 😎", "Your decision-making skills are officially elite. 😂"]
    },
    {
        question: "Would you rather spend a year travelling the world or a year living in your dream city?",
        options: ["TRAVEL THE WORLD 🌍", "LIVE IN MY DREAM CITY 🏙️"],
        reactions: ["Your passport is about to collect some serious stamps. ✈️", "You've finally found your own little paradise. ❤️"]
    },
    {
        question: "Would you rather have a personal stylist or a personal financial adviser?",
        options: ["PERSONAL STYLIST 👔", "FINANCIAL ADVISER 💰"],
        reactions: ["Every outfit is about to look expensive. 😎", "Your money finally has adult supervision. 😂"]
    },
    {
        question: "Would you rather be able to detect fake friends instantly or detect fake news instantly?",
        options: ["SPOT FAKE FRIENDS 👀", "SPOT FAKE NEWS 📰"],
        reactions: ["Your circle is about to get very small. 💀", "You're now the fact-checking department. 😂"]
    },
    {
        question: "Would you rather have to use a flip phone for a year or a computer with no internet for a year?",
        options: ["FLIP PHONE 📞", "OFFLINE COMPUTER 💻"],
        reactions: ["Welcome back to the early 2000s. 😂", "You've got a whole computer and absolutely nowhere to go. 😭"]
    },
    {
        question: "Would you rather have your best friend choose your hairstyle or your outfit for an entire year?",
        options: ["BEST FRIEND CHOOSES HAIR 💇", "BEST FRIEND CHOOSES OUTFITS 👗"],
        reactions: ["Hope your friend has good taste. 💀", "Your wardrobe is now under new management. 😂"]
    },
    {
        question: "Would you rather have to eat breakfast for dinner or dinner for breakfast every day?",
        options: ["BREAKFAST FOR DINNER 🥞", "DINNER FOR BREAKFAST 🍛"],
        reactions: ["Pancakes at midnight? You're living correctly. 😎", "Rice and stew at sunrise. Interesting lifestyle. 😂"]
    },
    {
        question: "Would you rather be able to control the weather or control the temperature of any room?",
        options: ["CONTROL THE WEATHER 🌦️", "CONTROL ROOM TEMPERATURE 🌡️"],
        reactions: ["You could finally end everyone's weather complaints. 😂", "No more arguments over the air conditioner. 😎"]
    },
    {
        question: "Would you rather have to give a speech every time you enter a room or sing every time you leave?",
        options: ["SPEECH ON ENTRY 🎤", "SONG ON EXIT 🎶"],
        reactions: ["Every entrance is now a political campaign. 😂", "Leaving the party has become a concert finale. 😭"]
    },
    {
        question: "Would you rather have unlimited free books or unlimited free video games?",
        options: ["FREE BOOKS 📚", "FREE VIDEO GAMES 🎮"],
        reactions: ["Your bookshelf is about to need its own room. 😎", "Your gaming backlog is now a lifetime commitment. 😂"]
    },
    {
        question: "Would you rather be able to see everyone's first impression of you or everyone's current opinion of you?",
        options: ["FIRST IMPRESSIONS 👀", "CURRENT OPINIONS 🧠"],
        reactions: ["Some of those first impressions might hurt. 😭", "You asked for honesty. Don't complain now. 💀"]
    },
    {
        question: "Would you rather have to work every Saturday or every Sunday?",
        options: ["WORK SATURDAYS 📅", "WORK SUNDAYS 😭"],
        reactions: ["Saturday plans have officially been cancelled. 💀", "Even Sunday peace has abandoned you. 😭"]
    },
    {
        question: "Would you rather be able to make anyone instantly forgive you or instantly trust you?",
        options: ["INSTANT FORGIVENESS ❤️", "INSTANT TRUST 🤝"],
        reactions: ["Your apology game has reached legendary status. 😂", "People believe in you before you even speak. 😎"]
    },
    {
        question: "Would you rather have a secret room in your house or a secret passage leading outside?",
        options: ["SECRET ROOM 🚪", "SECRET PASSAGE 🕵️"],
        reactions: ["Your private hideout is officially ready. 😎", "Escape routes for when guests overstay. 😂"]
    },
    {
        question: "Would you rather never have to iron clothes or never have to fold clothes?",
        options: ["NO IRONING 👔", "NO FOLDING 👕"],
        reactions: ["Wrinkles have officially lost the battle. 😎", "Your laundry chair can finally retire. 😂"]
    },
    {
        question: "Would you rather have your favourite song played at every event you attend or your name announced whenever you arrive?",
        options: ["MY SONG EVERYWHERE 🎵", "MY NAME ANNOUNCED 📢"],
        reactions: ["Every entrance has its own soundtrack. 😂", "Subtlety has officially left your personality. 😭"]
    },
    {
        question: "Would you rather be able to instantly fall asleep or instantly wake up feeling refreshed?",
        options: ["FALL ASLEEP INSTANTLY 😴", "WAKE UP REFRESHED ☀️"],
        reactions: ["No more staring at the ceiling for hours. 😭", "Morning people are about to fear you. 😂"]
    },
    {
        question: "Would you rather have a job you love with average pay or a job you dislike with excellent pay?",
        options: ["LOVE MY JOB ❤️", "EXCELLENT PAY 💰"],
        reactions: ["Your happiness is part of the compensation package. 😎", "Your bank account is smiling, but are you? 😂"]
    },
    {
        question: "Would you rather have to answer every phone call immediately or reply to every message immediately?",
        options: ["ANSWER EVERY CALL 📞", "REPLY TO EVERY MESSAGE 💬"],
        reactions: ["Your phone will never know peace again. 😭", "Your typing indicator is about to become permanent. 💀"]
    },
    {
        question: "Would you rather have a personal chef who makes only healthy food or one who makes only comfort food?",
        options: ["HEALTHY FOOD CHEF 🥗", "COMFORT FOOD CHEF 🍗"],
        reactions: ["Your body is going to thank you eventually. 😂", "Your happiness is well-seasoned. 😎"]
    },
    {
        question: "Would you rather have to wear wet socks all day or have a tiny stone in your shoe all day?",
        options: ["WET SOCKS 🧦", "STONE IN MY SHOE 👟"],
        reactions: ["Your feet are experiencing a personal tragedy. 😭", "Every step is a reminder of your poor choices. 💀"]
    },
    {
        question: "Would you rather be able to instantly clean any room or instantly organise any schedule?",
        options: ["CLEAN ANY ROOM 🧹", "ORGANISE ANY SCHEDULE 📅"],
        reactions: ["Your house will never embarrass you again. 😎", "Your calendar is about to become a masterpiece. 😂"]
    },
    {
        question: "Would you rather be stuck on a long road trip with someone who never stops talking or someone who plays terrible music?",
        options: ["NONSTOP TALKER 🗣️", "TERRIBLE MUSIC 🎵"],
        reactions: ["You are about to learn their entire life story. 😭", "Your ears are requesting emergency assistance. 💀"]
    },
    {
        question: "Would you rather have an extra hour every day or an extra day every month?",
        options: ["EXTRA HOUR DAILY ⏳", "EXTRA DAY MONTHLY 📆"],
        reactions: ["Small daily wins add up. Smart choice. 😎", "A whole extra day? That's a mini holiday. 😂"]
    },
    {
        question: "Would you rather always get free upgrades when travelling or never have your luggage lost?",
        options: ["FREE TRAVEL UPGRADES ✈️", "NEVER LOSE LUGGAGE 🧳"],
        reactions: ["Business class is calling your name. 😎", "Your suitcase will finally know how to behave. 😂"]
    },
    {
        question: "Would you rather be able to remember every conversation or remember every book you've ever read?",
        options: ["REMEMBER EVERY CONVERSATION 🗣️", "REMEMBER EVERY BOOK 📚"],
        reactions: ["Nobody can deny what they said around you. 💀", "Your brain has become a walking library. 😎"]
    },
    {
        question: "Would you rather have your favourite food taste amazing but look terrible or look amazing but taste terrible?",
        options: ["UGLY BUT DELICIOUS 🍲", "BEAUTIFUL BUT TERRIBLE 🤢"],
        reactions: ["Taste buds over aesthetics. You understand life. 😂", "Instagram will love it. Your stomach won't. 😭"]
    },
    {
        question: "Would you rather be able to instantly learn someone's intentions or instantly know their biggest fear?",
        options: ["KNOW THEIR INTENTIONS 👀", "KNOW THEIR FEAR 😳"],
        reactions: ["Nobody can play mind games with you again. 😎", "You now know exactly what makes people nervous. 💀"]
    },
    {
        question: "Would you rather have a home that cleans itself or a car that drives itself?",
        options: ["SELF-CLEANING HOME 🏡", "SELF-DRIVING CAR 🚘"],
        reactions: ["You can finally stop negotiating with your laundry. 😂", "Traffic just became your personal relaxation time. 😎"]
    },
    {
        question: "Would you rather be able to make one person laugh whenever you want or make one person fall asleep whenever you want?",
        options: ["MAKE SOMEONE LAUGH 😂", "MAKE SOMEONE SLEEP 😴"],
        reactions: ["You are now someone's favourite comedian. 😎", "Finally, a solution for people who never stop talking. 😂"]
    },
    {
        question: "Would you rather have your favourite actor play you in a movie or your favourite musician write a song about you?",
        options: ["ACTOR PLAYS ME 🎬", "MUSICIAN WRITES ABOUT ME 🎶"],
        reactions: ["Your life story is getting a Hollywood budget. 😎", "You're about to become someone's biggest hit. 😂"]
    },
    {
        question: "Would you rather have to give up coffee or give up your favourite soft drink?",
        options: ["NO MORE COFFEE ☕", "NO MORE SOFT DRINK 🥤"],
        reactions: ["Your mornings are about to become a serious struggle. 😭", "The bubbles will miss you. Stay strong. 😂"]
    },
    {
        question: "Would you rather have a permanent 10-minute delay on every video you watch or have every song skip its best part?",
        options: ["VIDEO DELAY 📺", "SONGS SKIP THE BEST PART 🎶"],
        reactions: ["Spoilers are now arriving before the actual video. 💀", "That's not a playlist. That's a personal attack. 😭"]
    },
    {
        question: "Would you rather have a wardrobe full of expensive clothes in the wrong size or affordable clothes that fit perfectly?",
        options: ["EXPENSIVE BUT WRONG SIZE 💎", "AFFORDABLE AND PERFECT FIT 👕"],
        reactions: ["The labels are impressive. The fit is a disaster. 😂", "Comfort and confidence. You know what's important. 😎"]
    },
    {
        question: "Would you rather never have to wait for food delivery or never have to wait for public transport?",
        options: ["INSTANT FOOD DELIVERY 🍕", "INSTANT TRANSPORT 🚌"],
        reactions: ["Your hunger has finally met its match. 😎", "You'll never be watching a bus disappear again. 😂"]
    },
    {
        question: "Would you rather have a friend who always tells you what you want to hear or one who always tells you the truth?",
        options: ["ALWAYS SUPPORTIVE 🤗", "ALWAYS HONEST 🗣️"],
        reactions: ["Comfort is nice, but sometimes you need reality. 😂", "Your feelings might get hurt, but at least you'll know. 😭"]
    },
    {
        question: "Would you rather be able to instantly repair broken things or instantly grow any plant?",
        options: ["REPAIR ANYTHING 🔧", "GROW ANY PLANT 🌱"],
        reactions: ["Your house is never calling a repair person again. 😎", "Your garden is about to become legendary. 🌿"]
    },
    {
        question: "Would you rather have a million dollars today or ten thousand dollars every month for life?",
        options: ["ONE MILLION TODAY 💰", "TEN THOUSAND MONTHLY 📅"],
        reactions: ["Big money, big decisions. Don't finish it in a weekend. 😂", "Consistent income is a beautiful thing. 😎"]
    },
    {
        question: "Would you rather always have perfect Wi-Fi or always have perfect mobile network coverage?",
        options: ["PERFECT WI-FI 📶", "PERFECT MOBILE NETWORK 📱"],
        reactions: ["Your downloads will never know struggle again. 😎", "No more walking around searching for signal. 😂"]
    },
    {
        question: "Would you rather have to attend every family gathering or every work social event?",
        options: ["EVERY FAMILY GATHERING 👨‍👩‍👧‍👦", "EVERY WORK EVENT 🥂"],
        reactions: ["Prepare for endless questions about your life. 😭", "Networking has become your full-time personality. 😂"]
    },
    {
        question: "Would you rather have your own private island or your own luxury apartment in every major city?",
        options: ["PRIVATE ISLAND 🏝️", "APARTMENTS EVERYWHERE 🏙️"],
        reactions: ["No neighbours. No noise. Just paradise. 😎", "Your travel accommodation problem is officially solved. 😂"]
    },
    {
        question: "Would you rather have to speak in public every week or write a 2,000-word essay every week?",
        options: ["PUBLIC SPEAKING 🎤", "WEEKLY ESSAYS ✍️"],
        reactions: ["Your confidence is about to get tested repeatedly. 😭", "Your keyboard deserves hazard pay. 😂"]
    },
    {
        question: "Would you rather have your favourite app deleted forever or your favourite website shut down forever?",
        options: ["LOSE MY FAVOURITE APP 📱", "LOSE MY FAVOURITE WEBSITE 🌐"],
        reactions: ["Your home screen will never look the same. 😭", "That bookmark is now a memory. 💀"]
    },
    {
        question: "Would you rather be able to instantly spot a scam or instantly spot a bad investment?",
        options: ["SPOT EVERY SCAM 🚨", "SPOT BAD INVESTMENTS 📉"],
        reactions: ["Nobody is collecting your money through nonsense again. 😎", "Your portfolio just got a personal security guard. 😂"]
    },
    {
        question: "Would you rather have to live without air conditioning or without hot water?",
        options: ["NO AIR CONDITIONING 🥵", "NO HOT WATER 🚿"],
        reactions: ["Summer is about to become your greatest enemy. 😭", "Cold showers are now part of your character development. 💀"]
    },
    {
        question: "Would you rather be able to control your dreams or never have nightmares again?",
        options: ["CONTROL MY DREAMS 🌙", "NO MORE NIGHTMARES 😌"],
        reactions: ["Your imagination is now your personal cinema. 😂", "Peaceful sleep is a priceless upgrade. ❤️"]
    },
    {
        question: "Would you rather have to wear shoes two sizes too big or clothes two sizes too small?",
        options: ["OVERSIZED SHOES 👞", "TIGHT CLOTHES 👕"],
        reactions: ["Every step sounds like someone walking in buckets. 😂", "Breathing has become an optional activity. 😭"]
    },
    {
        question: "Would you rather be able to instantly make any meal or instantly repair any electronic device?",
        options: ["MAKE ANY MEAL 🍳", "REPAIR ANY DEVICE 🔌"],
        reactions: ["Your kitchen is about to become a five-star restaurant. 😎", "Your family will never buy a new charger again. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of your favourite snack or your favourite drink?",
        options: ["FAVOURITE SNACK 🍿", "FAVOURITE DRINK 🥤"],
        reactions: ["Your snack cupboard is about to become historic. 😂", "Hydration has never looked this exciting. 😎"]
    },
    {
        question: "Would you rather have to tell your parents every time you make a mistake or tell your friends every time you get rejected?",
        options: ["PARENTS KNOW EVERYTHING 😭", "FRIENDS KNOW EVERY REJECTION 💔"],
        reactions: ["The family WhatsApp group is about to become a counselling centre. 💀", "Your friends are getting a full romantic reality show. 😂"]
    },
    {
        question: "Would you rather be able to instantly solve any puzzle or instantly win any board game?",
        options: ["SOLVE ANY PUZZLE 🧩", "WIN EVERY BOARD GAME 🎲"],
        reactions: ["Nothing can keep your brain busy for long. 😎", "Family game night just became unfair. 😂"]
    },
    {
        question: "Would you rather have your own theme song or your own signature dance?",
        options: ["MY OWN THEME SONG 🎵", "MY OWN SIGNATURE DANCE 💃"],
        reactions: ["Every entrance deserves a soundtrack. 😎", "The dance floor is officially yours. 😂"]
    },
    {
        question: "Would you rather never experience awkward silence or never experience awkward small talk?",
        options: ["NO AWKWARD SILENCE 🤐", "NO AWKWARD SMALL TALK 🗣️"],
        reactions: ["Conversation will always have a backup plan. 😂", "No more discussing the weather with strangers. 😭"]
    },
    {
        question: "Would you rather be able to instantly understand any joke or instantly remember every person's birthday?",
        options: ["UNDERSTAND EVERY JOKE 😂", "REMEMBER EVERY BIRTHDAY 🎂"],
        reactions: ["You'll finally get the joke before everyone stops laughing. 😭", "Your birthday reminders are now legendary. ❤️"]
    },
    {
        question: "Would you rather live in a world without advertising or a world without online reviews?",
        options: ["NO ADVERTISING 🚫", "NO ONLINE REVIEWS ⭐"],
        reactions: ["Peaceful browsing has finally arrived. 😎", "Every purchase is now a leap of faith. 💀"]
    },
    {
        question: "Would you rather have a guaranteed front-row seat at every concert or meet every artist backstage?",
        options: ["FRONT-ROW SEATS 🎤", "BACKSTAGE MEETINGS 🤝"],
        reactions: ["You'll be singing directly into the artist's soul. 😂", "Your camera roll is about to become historic. 😎"]
    },
    {
        question: "Would you rather always have to whisper or always have to shout?",
        options: ["WHISPER FOREVER 🤫", "SHOUT FOREVER 📢"],
        reactions: ["People will have to lean in for every conversation. 😂", "Your neighbours will know every detail of your life. 😭"]
    },
    {
        question: "Would you rather have an extra pocket on every outfit or never need a bag again?",
        options: ["EXTRA POCKETS 👖", "NO MORE BAGS 👜"],
        reactions: ["Your pockets are about to carry the entire household. 😂", "Hands free forever. That's real freedom. 😎"]
    },
    {
        question: "Would you rather have to use public transport for every journey or walk everywhere for a year?",
        options: ["PUBLIC TRANSPORT 🚌", "WALK EVERYWHERE 🚶"],
        reactions: ["Every journey is now an adventure with strangers. 😂", "Your fitness tracker is about to break records. 💀"]
    },
    {
        question: "Would you rather be able to instantly decorate any room or instantly organise any messy desk?",
        options: ["DECORATE ANY ROOM 🛋️", "ORGANISE ANY DESK 🗂️"],
        reactions: ["Interior design has officially become your superpower. 😎", "Your workspace will finally stop looking like a crime scene. 😂"]
    },
    {
        question: "Would you rather have to use a computer without a mouse or a phone without a touchscreen?",
        options: ["NO COMPUTER MOUSE 🖱️", "NO TOUCHSCREEN 📱"],
        reactions: ["Keyboard shortcuts are about to become your best friend. 😭", "Welcome back to the era of physical buttons. 💀"]
    },
    {
        question: "Would you rather have every photo you take come out perfect or every video you record come out perfect?",
        options: ["PERFECT PHOTOS 📸", "PERFECT VIDEOS 🎥"],
        reactions: ["Your gallery is about to look professionally edited. 😎", "Your memories are getting the full cinema treatment. 😂"]
    },
    {
        question: "Would you rather have to wear a costume every Friday or speak with a different accent every Monday?",
        options: ["FRIDAY COSTUMES 🎭", "MONDAY ACCENTS 🗣️"],
        reactions: ["Your colleagues will never know what character is coming next. 😂", "Monday meetings just became international. 😭"]
    },
    {
        question: "Would you rather have unlimited free coffee or unlimited free desserts?",
        options: ["FREE COFFEE ☕", "FREE DESSERTS 🍰"],
        reactions: ["Your mornings are now permanently upgraded. 😎", "Your sweet tooth just won the lottery. 😂"]
    },
    {
        question: "Would you rather know exactly when someone misses you or exactly when someone talks about you?",
        options: ["KNOW WHO MISSES ME ❤️", "KNOW WHO TALKS ABOUT ME 👂"],
        reactions: ["Your heart is about to receive some interesting updates. 🥹", "Your name is trending somewhere. Find out why. 😂"]
    },
    {
        question: "Would you rather have a personal security guard or a personal life coach?",
        options: ["PERSONAL SECURITY 🛡️", "PERSONAL LIFE COACH 🧠"],
        reactions: ["Nobody is disturbing your peace again. 😎", "Your decisions are finally getting professional supervision. 😂"]
    },
    {
        question: "Would you rather have to eat every meal with chopsticks or drink every drink through a straw?",
        options: ["CHOPSTICKS ONLY 🥢", "STRAW ONLY 🥤"],
        reactions: ["Your food is about to become a serious challenge. 😂", "Even water needs a little extra effort now. 😭"]
    },
    {
        question: "Would you rather have a guaranteed peaceful life or a guaranteed exciting life?",
        options: ["PEACEFUL LIFE 🧘", "EXCITING LIFE 🎢"],
        reactions: ["No drama, no stress, just pure enjoyment. ❤️", "You clearly enjoy living on the edge. 😂"]
    },
    {
        question: "Would you rather be able to instantly find a parking space or instantly find an empty seat anywhere?",
        options: ["PERFECT PARKING 🅿️", "EMPTY SEAT EVERYWHERE 🪑"],
        reactions: ["Parking struggles have officially been defeated. 😎", "Your legs are grateful for this decision. 😂"]
    },
    {
        question: "Would you rather have to delete all your old photos or all your old messages?",
        options: ["DELETE OLD PHOTOS 🖼️", "DELETE OLD MESSAGES 💬"],
        reactions: ["Those memories are going into retirement. 🥲", "Some conversations are better left in the past. 😂"]
    },
    {
        question: "Would you rather be able to instantly make friends anywhere or instantly become comfortable anywhere?",
        options: ["MAKE FRIENDS EASILY 🤝", "FEEL COMFORTABLE ANYWHERE 😌"],
        reactions: ["You've never met a stranger in your life. 😂", "Social anxiety just got permanently evicted. 😎"]
    },
    {
        question: "Would you rather have to attend a wedding every weekend or a birthday party every weekend?",
        options: ["WEDDINGS EVERY WEEKEND 💍", "BIRTHDAYS EVERY WEEKEND 🎂"],
        reactions: ["Your dancing shoes are getting serious overtime. 😂", "Cake for days. Your calendar is looking sweet. 😎"]
    },
    {
        question: "Would you rather be able to see one year into the future or change one decision from your past?",
        options: ["SEE ONE YEAR AHEAD 🔮", "CHANGE ONE PAST DECISION ⏪"],
        reactions: ["Future spoilers could be very useful. 👀", "Choose wisely. You only get one edit. 😭"]
    },
    {
        question: "Would you rather have a home library or a home recording studio?",
        options: ["HOME LIBRARY 📚", "RECORDING STUDIO 🎙️"],
        reactions: ["Your quiet corner is about to become legendary. 😎", "The next global hit might be recorded in your bedroom. 😂"]
    },
    {
        question: "Would you rather have to give up your favourite social media platform or your favourite messaging app?",
        options: ["LOSE SOCIAL MEDIA 📵", "LOSE MESSAGING APP 💬"],
        reactions: ["Your timeline will miss your contributions. 😭", "Your friends are about to start sending carrier pigeons. 💀"]
    },
    {
        question: "Would you rather be able to instantly calm a crying baby or instantly calm an angry adult?",
        options: ["CALM A BABY 👶", "CALM AN ANGRY ADULT 😤"],
        reactions: ["Parents everywhere are about to fight for your services. 😂", "You've just unlocked a very rare life skill. 😎"]
    },
    {
        question: "Would you rather have a personal tailor or a personal shoe designer?",
        options: ["PERSONAL TAILOR 🧵", "PERSONAL SHOE DESIGNER 👟"],
        reactions: ["Every outfit is going to fit like it was made for you. 😎", "Your shoe collection is about to become iconic. 😂"]
    },
    {
        question: "Would you rather never have to pay rent or never have to pay for groceries?",
        options: ["NO RENT 🏠", "NO GROCERY BILLS 🛒"],
        reactions: ["A roof over your head without the monthly stress. 😭", "Your supermarket bill has officially disappeared. 😎"]
    },
    {
        question: "Would you rather have to reveal your biggest fear on a first date or reveal your biggest regret?",
        options: ["BIGGEST FEAR 😳", "BIGGEST REGRET 🥲"],
        reactions: ["That's a lot of vulnerability before dessert. 😭", "The date just turned into a therapy session. 💀"]
    },
    {
        question: "Would you rather be able to instantly fix any argument or instantly understand any disagreement?",
        options: ["FIX ARGUMENTS 🤝", "UNDERSTAND DISAGREEMENTS 🧠"],
        reactions: ["Your group chat desperately needs your services. 😂", "You can finally see both sides without losing your mind. 😎"]
    },
    {
        question: "Would you rather have to use a keyboard with no space bar or a phone with no back button?",
        options: ["NO SPACE BAR ⌨️", "NO BACK BUTTON 📱"],
        reactions: ["Your sentences are about to become one long word. 💀", "Every wrong tap is now a permanent commitment. 😭"]
    },
    {
        question: "Would you rather always know the best route to anywhere or always know the best time to leave?",
        options: ["BEST ROUTE 🗺️", "BEST DEPARTURE TIME ⏰"],
        reactions: ["Getting lost is no longer part of your story. 😎", "You'll never be the person running late again. 😂"]
    },
    {
        question: "Would you rather have to eat spicy food every day or bland food every day?",
        options: ["SPICY FOOD 🌶️", "BLAND FOOD 🥔"],
        reactions: ["Your taste buds are about to enter battle mode. 😭", "Food has become a basic survival requirement. 💀"]
    },
    {
        question: "Would you rather have a personal photographer who follows you everywhere or a personal assistant who handles every phone call?",
        options: ["PHOTOGRAPHER 📸", "CALL-HANDLING ASSISTANT 📞"],
        reactions: ["Every moment is now content. 😂", "You have officially outsourced awkward conversations. 😎"]
    },
    {
        question: "Would you rather always have a full tank of fuel or always have a fully charged phone?",
        options: ["FULL TANK ⛽", "FULL PHONE BATTERY 🔋"],
        reactions: ["Fuel prices can no longer intimidate you. 😎", "Your charger has officially become unemployed. 😂"]
    },
    {
        question: "Would you rather have to spend a month without speaking or a month without using the internet?",
        options: ["NO SPEAKING 🤐", "NO INTERNET 🌐"],
        reactions: ["Your notes app is about to get very busy. 😭", "You've entered the world's longest digital detox. 💀"]
    },
    {
        question: "Would you rather be able to instantly find your soulmate or instantly find your dream job?",
        options: ["FIND MY SOULMATE ❤️", "FIND MY DREAM JOB 💼"],
        reactions: ["Love has officially entered the chat. 🥹", "Your career journey just skipped several difficult chapters. 😎"]
    },
    {
        question: "Would you rather have your entire life filmed as a reality show or have your life turned into a video game?",
        options: ["REALITY SHOW 📺", "VIDEO GAME 🎮"],
        reactions: ["The producers are already preparing your dramatic soundtrack. 😂", "At least you might get extra lives. 💀"]
    },
    {
        question: "Would you rather always have to use voice notes or always have to make video calls?",
        options: ["VOICE NOTES 🎙️", "VIDEO CALLS 📹"],
        reactions: ["Your friends are getting five-minute explanations for everything. 😂", "No more hiding behind the camera-off excuse. 😭"]
    },
    {
        question: "Would you rather be able to instantly recognise every song or instantly recognise every film?",
        options: ["RECOGNISE EVERY SONG 🎵", "RECOGNISE EVERY FILM 🎬"],
        reactions: ["You're now the human Shazam. 😎", "Movie trivia has officially become your territory. 😂"]
    },
    {
        question: "Would you rather have to give up your favourite hobby or your favourite comfort food?",
        options: ["GIVE UP MY HOBBY 🎨", "GIVE UP MY COMFORT FOOD 🍕"],
        reactions: ["Your free time will never feel the same. 🥲", "That's a heartbreak served without seasoning. 😭"]
    },
    {
        question: "Would you rather always have someone to travel with or always have someone to eat with?",
        options: ["TRAVEL PARTNER ✈️", "FOOD PARTNER 🍽️"],
        reactions: ["Every adventure is better with good company. ❤️", "No meal deserves to be enjoyed alone. 😂"]
    },
    {
        question: "Would you rather have a magical closet that gives you any outfit or a magical kitchen that makes any meal?",
        options: ["MAGICAL CLOSET 🪄", "MAGICAL KITCHEN 🍲"],
        reactions: ["You will never ask what to wear again. 😎", "Your cravings have officially met their match. 😂"]
    },
    {
        question: "Would you rather be able to instantly make a room quiet or instantly make a room lively?",
        options: ["INSTANT SILENCE 🤫", "INSTANT PARTY 🎉"],
        reactions: ["The power to silence a noisy room is priceless. 😂", "You are now the official atmosphere manager. 😎"]
    },
    {
        question: "Would you rather have your birthday celebrated for an entire week or get one huge surprise celebration?",
        options: ["BIRTHDAY WEEK 🎂", "ONE HUGE SURPRISE 🎁"],
        reactions: ["Seven days of attention. You clearly understand life. 😂", "The suspense alone is going to be worth it. 😭"]
    },
    {
        question: "Would you rather never have to stand in the rain or never have to stand in the sun?",
        options: ["NO RAIN 🌧️", "NO HARSH SUN ☀️"],
        reactions: ["Your shoes and hairstyle are safe forever. 😎", "Your skin has officially entered permanent comfort mode. 😂"]
    },
    {
        question: "Would you rather have to wear a name tag everywhere or introduce yourself to every new person you meet?",
        options: ["NAME TAG FOREVER 🏷️", "INTRODUCE MYSELF EVERY TIME 🤝"],
        reactions: ["You're basically a walking conference attendee. 😂", "Your handshake and introduction are getting professional. 😎"]
    },
    {
        question: "Would you rather be able to instantly finish any task or instantly understand any difficult topic?",
        options: ["FINISH TASKS INSTANTLY ⚡", "UNDERSTAND ANY TOPIC 🧠"],
        reactions: ["Your to-do list has officially surrendered. 😎", "Exams and complicated conversations are no longer threats. 😂"]
    },
    {
        question: "Would you rather have your own private beach or your own private mountain cabin?",
        options: ["PRIVATE BEACH 🏖️", "MOUNTAIN CABIN 🏔️"],
        reactions: ["Sunsets, waves and absolutely no responsibilities. 😎", "Fresh air and peace far away from everybody. ❤️"]
    },
    {
        question: "Would you rather be able to instantly detect bad vibes or instantly improve someone's mood?",
        options: ["DETECT BAD VIBES 👀", "IMPROVE MOODS 😊"],
        reactions: ["Your intuition is now operating at premium level. 😂", "You've become the human sunshine department. ☀️"]
    },
    {
        question: "Would you rather never have to make a difficult decision or always know the consequences of every decision?",
        options: ["NO DIFFICULT DECISIONS 🤷", "KNOW EVERY CONSEQUENCE 🔮"],
        reactions: ["Decision fatigue has officially been defeated. 😎", "No more surprises, but where's the adventure? 😂"]
    },
    {
        question: "Would you rather have a house with a swimming pool or a house with a rooftop garden?",
        options: ["PRIVATE SWIMMING POOL 🏊", "ROOFTOP GARDEN 🌿"],
        reactions: ["Summer weekends are about to be elite. 😎", "Your house is becoming a peaceful little paradise. ❤️"]
    },
    {
        question: "Would you rather have to watch every film with subtitles or listen to every song without lyrics?",
        options: ["SUBTITLES FOREVER 🎬", "INSTRUMENTALS ONLY 🎼"],
        reactions: ["Your eyes are now doing half the acting. 😂", "The melody stays, but the lyrics have retired. 😭"]
    },
    {
        question: "Would you rather always have the perfect comeback or always have the perfect first impression?",
        options: ["PERFECT COMEBACK 🗣️", "PERFECT FIRST IMPRESSION ✨"],
        reactions: ["Nobody is getting the last word on you again. 😂", "Every introduction is now a flawless performance. 😎"]
    },
    {
        question: "Would you rather have a personal trainer who never lets you quit or a personal chef who never lets you eat unhealthy food?",
        options: ["STRICT PERSONAL TRAINER 🏋️", "STRICT HEALTHY CHEF 🥗"],
        reactions: ["Your muscles are going to remember this decision. 😭", "Your cravings are about to meet a very strict supervisor. 😂"]
    },
    {
        question: "Would you rather be able to instantly find the answer to any question or instantly learn the answer to any mystery?",
        options: ["ANSWER ANY QUESTION ❓", "SOLVE ANY MYSTERY 🕵️"],
        reactions: ["Google has officially become unnecessary. 😎", "Every unsolved mystery is now your personal project. 😂"]
    },
    {
        question: "Would you rather have to spend every holiday with your colleagues or every weekend with your extended family?",
        options: ["HOLIDAYS WITH COLLEAGUES 🏢", "WEEKENDS WITH FAMILY 👨‍👩‍👧‍👦"],
        reactions: ["Your work-life balance has become a group activity. 😭", "There will be food, questions and absolutely no escape. 😂"]
    },
    {
        question: "Would you rather always have a perfectly organised inbox or a perfectly organised photo gallery?",
        options: ["CLEAN INBOX 📧", "CLEAN PHOTO GALLERY 🖼️"],
        reactions: ["Zero unread emails. You're living the dream. 😎", "No more scrolling through 900 screenshots to find one photo. 😂"]
    },
    {
        question: "Would you rather have to do all your shopping online or do all your shopping in physical stores?",
        options: ["ONLINE SHOPPING 🛒", "PHYSICAL STORES 🏬"],
        reactions: ["Your delivery person is about to know you personally. 😂", "Your weekends are now dedicated to shopping trips. 😭"]
    },
    {
        question: "Would you rather have a guaranteed peaceful relationship or a guaranteed successful career?",
        options: ["PEACEFUL RELATIONSHIP ❤️", "SUCCESSFUL CAREER 📈"],
        reactions: ["Love without unnecessary drama is a serious blessing. 🥹", "Your professional goals are about to become reality. 😎"]
    },
    {
        question: "Would you rather be able to instantly recover from embarrassment or instantly recover from heartbreak?",
        options: ["NO MORE EMBARRASSMENT 😳", "NO MORE HEARTBREAK 💔"],
        reactions: ["You can finally walk away from awkward moments like a legend. 😂", "Your heart deserves that kind of protection. ❤️"]
    },
    {
        question: "Would you rather have to give up headphones or give up speakers?",
        options: ["NO HEADPHONES 🎧", "NO SPEAKERS 🔊"],
        reactions: ["Private listening has officially ended. 😭", "Your room will never have its own soundtrack again. 💀"]
    },
    {
        question: "Would you rather have a personal translator or a personal travel planner?",
        options: ["PERSONAL TRANSLATOR 🌍", "PERSONAL TRAVEL PLANNER 🧳"],
        reactions: ["Every conversation around the world is now accessible. 😎", "Your holidays are about to become perfectly organised. 😂"]
    },
    {
        question: "Would you rather always know what gift to buy someone or always know what to say when someone is upset?",
        options: ["PERFECT GIFTS 🎁", "PERFECT COMFORTING WORDS ❤️"],
        reactions: ["Your gift-giving reputation is about to become legendary. 😎", "People will come to you when life gets difficult. 🥹"]
    },
    {
        question: "Would you rather have to live in a world with no music or a world with no films?",
        options: ["NO MUSIC 🎶", "NO FILMS 🎬"],
        reactions: ["No soundtrack for life? That's a cruel universe. 😭", "Your movie nights have officially disappeared. 💀"]
    },
    {
        question: "Would you rather be able to instantly spot a bad habit or instantly replace a bad habit?",
        options: ["SPOT BAD HABITS 🔍", "REPLACE BAD HABITS 🔄"],
        reactions: ["Self-awareness is about to hit very hard. 😂", "Personal growth just got a shortcut. 😎"]
    },
    {
        question: "Would you rather have to spend a year with no holidays or a year with no weekends?",
        options: ["NO HOLIDAYS 📅", "NO WEEKENDS 😭"],
        reactions: ["Your calendar has become extremely disrespectful. 💀", "Work has officially taken over your entire existence. 😭"]
    },
    {
        question: "Would you rather have a magic notebook that answers questions or a magic mirror that gives advice?",
        options: ["ANSWERING NOTEBOOK 📓", "ADVICE MIRROR 🪞"],
        reactions: ["Homework and curiosity have met their match. 😎", "Your reflection is about to become your life coach. 😂"]
    },
    {
        question: "Would you rather have to use only cash or only digital payments for the rest of your life?",
        options: ["CASH ONLY 💵", "DIGITAL PAYMENTS 📲"],
        reactions: ["Your wallet is about to become a permanent travel companion. 😂", "Your banking app is now your entire financial life. 😭"]
    },
    {
        question: "Would you rather have every stranger remember your name or every stranger remember your face?",
        options: ["REMEMBER MY NAME 🏷️", "REMEMBER MY FACE 👀"],
        reactions: ["You're making an impression before you even arrive. 😎", "You can never quietly disappear from a crowd again. 😂"]
    },
    {
        question: "Would you rather have a personal chef for breakfast or a personal cleaner for your entire house?",
        options: ["BREAKFAST CHEF 🥞", "HOUSE CLEANER 🧹"],
        reactions: ["Waking up to fresh breakfast is elite living. 😎", "Your weekends are finally free from cleaning duties. 😂"]
    },
    {
        question: "Would you rather be able to instantly repair a friendship or instantly move on from a failed friendship?",
        options: ["REPAIR THE FRIENDSHIP 🤝", "MOVE ON PEACEFULLY 🕊️"],
        reactions: ["Some connections are worth saving. ❤️", "Protecting your peace is also a win. 😌"]
    },
    {
        question: "Would you rather have unlimited free internet or unlimited free electricity?",
        options: ["FREE INTERNET 🌐", "FREE ELECTRICITY ⚡"],
        reactions: ["Your data worries have officially disappeared. 😎", "Your electricity meter can finally rest. 😂"]
    },
    {
        question: "Would you rather have to wear your favourite colour every day or never wear it again?",
        options: ["FAVOURITE COLOUR FOREVER 🎨", "NEVER WEAR IT AGAIN 🚫"],
        reactions: ["Your entire wardrobe is about to become one big theme. 😂", "Time to discover a whole new personality. 😭"]
    },
    {
        question: "Would you rather know exactly how much everyone earns or know exactly how much everyone saves?",
        options: ["KNOW EVERYONE'S INCOME 💰", "KNOW EVERYONE'S SAVINGS 🏦"],
        reactions: ["Salary conversations are about to get very uncomfortable. 😂", "You might discover who's actually financially responsible. 👀"]
    },
    {
        question: "Would you rather have a lifetime supply of your favourite perfume or your favourite shoes?",
        options: ["FAVOURITE PERFUME 🌸", "FAVOURITE SHOES 👟"],
        reactions: ["You'll leave a signature wherever you go. 😎", "Your shoe collection is about to become unstoppable. 😂"]
    },
    {
        question: "Would you rather have to sing your feelings or write your feelings in a public diary?",
        options: ["SING MY FEELINGS 🎤", "PUBLIC DIARY 📖"],
        reactions: ["Every emotion now comes with a chorus. 😂", "Your private thoughts have become public literature. 😭"]
    },
    {
        question: "Would you rather always have someone to motivate you or someone to challenge you?",
        options: ["CONSTANT MOTIVATION 🔥", "CONSTANT CHALLENGE 🧠"],
        reactions: ["Your personal cheerleader is always on duty. 😎", "Growth is coming, whether you're ready or not. 😂"]
    },
    {
        question: "Would you rather be able to instantly find your dream home or instantly afford your dream home?",
        options: ["FIND MY DREAM HOME 🏡", "AFFORD MY DREAM HOME 💰"],
        reactions: ["The perfect location is waiting for you. 😎", "The keys are practically in your hand. 😂"]
    },
    {
        question: "Would you rather have to give up all desserts or all fried food?",
        options: ["NO DESSERTS 🍰", "NO FRIED FOOD 🍗"],
        reactions: ["Your sweet tooth is about to enter mourning. 😭", "Your favourite crispy meals are saying goodbye. 💀"]
    },
    {
        question: "Would you rather have your own personal island chef or your own personal island gardener?",
        options: ["ISLAND CHEF 🍳", "ISLAND GARDENER 🌴"],
        reactions: ["Paradise with room service. Excellent choice. 😎", "Your island is about to look like a travel magazine. 😂"]
    },
    {
        question: "Would you rather never have to apologise or never have to forgive anyone?",
        options: ["NEVER APOLOGISE 🤐", "NEVER FORGIVE 💀"],
        reactions: ["Accountability has left the building. 😂", "Your grudges are about to become permanent residents. 😭"]
    },
    {
        question: "Would you rather have a perfect memory of every happy moment or be able to forget every painful moment?",
        options: ["REMEMBER EVERY HAPPY MOMENT 🥹", "FORGET EVERY PAINFUL MOMENT 🕊️"],
        reactions: ["Your mind becomes a collection of beautiful memories. ❤️", "A fresh start sounds like a beautiful gift. 🥹"]
    },
    {
        question: "Would you rather be able to instantly find the perfect gift or instantly find the perfect words?",
        options: ["PERFECT GIFT 🎁", "PERFECT WORDS 💬"],
        reactions: ["Nobody is ever getting a disappointing present again. 😂", "You've officially mastered communication. 😎"]
    },
    {
        question: "Would you rather have to live without air travel or without road travel?",
        options: ["NO AIR TRAVEL ✈️", "NO ROAD TRAVEL 🚗"],
        reactions: ["Long-distance journeys just got significantly longer. 😭", "Your car keys have officially become decoration. 💀"]
    },
    {
        question: "Would you rather be able to instantly make someone tell the truth or instantly make someone apologise sincerely?",
        options: ["FORCE THE TRUTH 🗣️", "GET A SINCERE APOLOGY ❤️"],
        reactions: ["Some secrets are about to come into the light. 👀", "Finally, an apology without the 'if I offended you'. 😂"]
    },
    {
        question: "Would you rather have unlimited free concert tickets or unlimited free sports tickets?",
        options: ["FREE CONCERTS 🎤", "FREE SPORTS EVENTS 🏟️"],
        reactions: ["Your weekends are about to be filled with live music. 😎", "Front-row energy without front-row prices. 😂"]
    },
    {
        question: "Would you rather always have a clean kitchen or always have a clean bathroom?",
        options: ["CLEAN KITCHEN 🍽️", "CLEAN BATHROOM 🚿"],
        reactions: ["Cooking and eating just became more enjoyable. 😎", "Your morning routine has officially been upgraded. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who handles your emails or one who handles your appointments?",
        options: ["EMAIL ASSISTANT 📧", "APPOINTMENT ASSISTANT 📅"],
        reactions: ["Your inbox is finally getting the respect it deserves. 😂", "You'll never double-book yourself again. 😎"]
    },
    {
        question: "Would you rather have to spend every evening with friends or every evening completely alone?",
        options: ["FRIENDS EVERY EVENING 🫂", "ALONE EVERY EVENING 🧘"],
        reactions: ["Your social battery is going to need a charging station. 😂", "Peace and quiet have officially become your lifestyle. 😎"]
    },
    {
        question: "Would you rather have a guaranteed happy ending to every film or never see a spoiler again?",
        options: ["HAPPY ENDINGS ALWAYS ❤️", "NO MORE SPOILERS 🚫"],
        reactions: ["Even the saddest films are getting a miracle. 😂", "Your viewing experience is finally protected. 😎"]
    },
    {
        question: "Would you rather be able to instantly remember where you parked or instantly remember every password?",
        options: ["REMEMBER PARKING SPOTS 🚘", "REMEMBER EVERY PASSWORD 🔐"],
        reactions: ["No more wandering around the car park looking confused. 😂", "Your password reset days are officially over. 😎"]
    },
    {
        question: "Would you rather have to give up online shopping or food delivery?",
        options: ["NO ONLINE SHOPPING 🛍️", "NO FOOD DELIVERY 🍔"],
        reactions: ["Your shopping cart is officially entering retirement. 😭", "You're going to have to meet the kitchen again. 😂"]
    },
    {
        question: "Would you rather be able to instantly improve your confidence or instantly improve your discipline?",
        options: ["UNSHAKABLE CONFIDENCE 😎", "UNBREAKABLE DISCIPLINE 🎯"],
        reactions: ["You walk into every room like you belong there. 🔥", "Your goals are about to become non-negotiable. 😂"]
    },
    {
        question: "Would you rather have a personal barber or a personal massage therapist?",
        options: ["PERSONAL BARBER 💈", "PERSONAL MASSAGE THERAPIST 💆"],
        reactions: ["Fresh cuts on demand. That's luxury. 😎", "Your stress levels are about to resign. 😂"]
    },
    {
        question: "Would you rather always have a good story to tell or always have a good question to ask?",
        options: ["GREAT STORIES 📖", "GREAT QUESTIONS ❓"],
        reactions: ["You're about to become everyone's favourite storyteller. 😂", "Every conversation is now unexpectedly interesting. 😎"]
    },
    {
        question: "Would you rather have to spend a year without television or a year without video games?",
        options: ["NO TELEVISION 📺", "NO VIDEO GAMES 🎮"],
        reactions: ["Your favourite shows are going to miss you. 😭", "Your gaming console is officially collecting dust. 💀"]
    },
    {
        question: "Would you rather always know the fastest way to finish a task or the best way to do it?",
        options: ["FASTEST METHOD ⚡", "BEST METHOD 🏆"],
        reactions: ["Efficiency is your new middle name. 😎", "Quality over shortcuts. You understand the assignment. 😂"]
    },
    {
        question: "Would you rather be able to instantly calm your own anxiety or instantly calm someone else's anxiety?",
        options: ["CALM MYSELF 🧘", "CALM SOMEONE ELSE ❤️"],
        reactions: ["Peace of mind is a superpower worth having. 🥹", "You're becoming someone's safe place. ❤️"]
    },
    {
        question: "Would you rather have to wear the same shoes for five years or the same jacket for five years?",
        options: ["SAME SHOES 👟", "SAME JACKET 🧥"],
        reactions: ["Those shoes are about to become family heirlooms. 😂", "Your jacket is now part of your identity. 💀"]
    },
    {
        question: "Would you rather be able to instantly find a lost pet or instantly find a lost child?",
        options: ["FIND LOST PETS 🐕", "FIND LOST CHILDREN 🧒"],
        reactions: ["Every missing furry friend gets a happy reunion. ❤️", "That ability could make a life-changing difference. ❤️"]
    },
    {
        question: "Would you rather have a personal chef who cooks your favourite meals or a personal trainer who guarantees your fitness goals?",
        options: ["FAVOURITE MEALS 🍲", "GUARANTEED FITNESS 🏋️"],
        reactions: ["Good food without the kitchen stress. Perfect. 😎", "Results without guesswork. Your future self approves. 😂"]
    },
    {
        question: "Would you rather have to give up your favourite holiday destination or never visit a new country again?",
        options: ["LOSE MY FAVOURITE DESTINATION 🏝️", "NEVER VISIT NEW COUNTRIES 🌍"],
        reactions: ["Your favourite place will always have a special place in your heart. 🥲", "The world is too big to stop exploring. 😭"]
    },
    {
        question: "Would you rather have an automatic savings account that doubles your deposits or an investment that guarantees steady monthly returns?",
        options: ["DOUBLE MY SAVINGS 💰", "STEADY MONTHLY RETURNS 📈"],
        reactions: ["Your savings account is working harder than you are. 😂", "Consistency is looking very attractive right now. 😎"]
    },
    {
        question: "Would you rather have to live with a very loud alarm clock or a very loud doorbell?",
        options: ["LOUD ALARM ⏰", "LOUD DOORBELL 🔔"],
        reactions: ["Waking up is now a public announcement. 😭", "Every visitor will arrive with a jump scare. 😂"]
    },
    {
        question: "Would you rather always have the courage to try something new or always have the patience to master something difficult?",
        options: ["COURAGE TO TRY 🔥", "PATIENCE TO MASTER 🎯"],
        reactions: ["Fear is no longer making your decisions. 😎", "Slow progress is still progress. You've got this. ❤️"]
    },
    {
        question: "Would you rather be able to instantly find a solution to any problem or instantly prevent any problem?",
        options: ["SOLVE ANY PROBLEM 🧩", "PREVENT ANY PROBLEM 🛡️"],
        reactions: ["You're the emergency contact for the entire planet. 😂", "Your life is about to become suspiciously peaceful. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of fresh flowers or a lifetime supply of scented candles?",
        options: ["FRESH FLOWERS 💐", "SCENTED CANDLES 🕯️"],
        reactions: ["Your home will smell like a romantic movie. ❤️", "Your relaxation routine is about to become elite. 😎"]
    },
    {
        question: "Would you rather have to spend one month without social media or one month without music?",
        options: ["NO SOCIAL MEDIA 📵", "NO MUSIC 🎧"],
        reactions: ["You might finally discover what silence feels like. 😂", "A month without music is a serious emotional challenge. 😭"]
    },
    {
        question: "Would you rather have a guaranteed seat on every flight or guaranteed upgrades on every hotel stay?",
        options: ["GUARANTEED FLIGHT SEAT ✈️", "GUARANTEED HOTEL UPGRADE 🏨"],
        reactions: ["No more airport standby anxiety. 😎", "Your hotel room is about to become a suite every time. 😂"]
    },
    {
        question: "Would you rather be able to instantly spot a fake smile or instantly spot fake confidence?",
        options: ["SPOT FAKE SMILES 🙂", "SPOT FAKE CONFIDENCE 🎭"],
        reactions: ["You can tell when someone is smiling through pain. 👀", "The bluff detector is officially activated. 😂"]
    },
    {
        question: "Would you rather have to cook every meal yourself or never be allowed to cook again?",
        options: ["COOK EVERY MEAL 🍳", "NEVER COOK AGAIN 🚫"],
        reactions: ["Your kitchen skills are about to level up whether you like it or not. 😂", "Someone else is permanently in charge of the stove. 😎"]
    },
    {
        question: "Would you rather have your own personal library of every book ever written or access to every online course for free?",
        options: ["EVERY BOOK 📚", "EVERY ONLINE COURSE 🎓"],
        reactions: ["Your shelves are about to become a universe of knowledge. 😎", "You're about to collect skills like they're souvenirs. 😂"]
    },
    {
        question: "Would you rather be able to instantly get over an awkward conversation or instantly remember every useful thing you've learned?",
        options: ["FORGET AWKWARD MOMENTS 😭", "REMEMBER EVERYTHING USEFUL 🧠"],
        reactions: ["No more replaying that conversation at 2 a.m. 😂", "Your brain is now an unlimited knowledge vault. 😎"]
    },
    {
        question: "Would you rather have a home with a huge kitchen or a huge living room?",
        options: ["HUGE KITCHEN 🍳", "HUGE LIVING ROOM 🛋️"],
        reactions: ["Cooking and hosting just became your favourite hobbies. 😎", "There is now enough room for everybody and their opinions. 😂"]
    },
    {
        question: "Would you rather have a friend who always arrives early or one who always brings food?",
        options: ["ALWAYS EARLY ⏰", "ALWAYS BRINGS FOOD 🍕"],
        reactions: ["Finally, someone who respects time. 😂", "Forget punctuality. This friend understands priorities. 😎"]
    },
    {
        question: "Would you rather have to use a phone with no camera or a phone with no internet browser?",
        options: ["NO CAMERA 📷", "NO BROWSER 🌐"],
        reactions: ["Your memories will have to live outside your gallery. 😭", "Every random question is now going unanswered. 💀"]
    },
    {
        question: "Would you rather be able to instantly tell when someone is bored or instantly tell when someone is uncomfortable?",
        options: ["SPOT BOREDOM 🥱", "SPOT DISCOMFORT 😬"],
        reactions: ["Your stories will finally know when to end. 😂", "You'll know exactly when someone needs a little space. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of your favourite chocolate or your favourite ice cream?",
        options: ["UNLIMITED CHOCOLATE 🍫", "UNLIMITED ICE CREAM 🍦"],
        reactions: ["Your sweet tooth has officially won the lottery. 😂", "Your freezer is about to become a happiness factory. 😎"]
    },
    {
        question: "Would you rather never have to wait for an important reply or never have to worry about missing an important call?",
        options: ["INSTANT REPLIES 💬", "NEVER MISS CALLS 📞"],
        reactions: ["The typing bubble will never stress you again. 😭", "Your phone will always catch the important moments. 😎"]
    },
    {
        question: "Would you rather be able to instantly learn a new language or instantly learn a new instrument?",
        options: ["NEW LANGUAGE 🌍", "NEW INSTRUMENT 🎹"],
        reactions: ["A whole new world of conversations is waiting. 😎", "Your living room is about to host private concerts. 😂"]
    },
    {
        question: "Would you rather have a personal driver who knows every shortcut or a personal assistant who remembers everything?",
        options: ["SHORTCUT-EXPERT DRIVER 🚘", "MEMORY-EXPERT ASSISTANT 🧠"],
        reactions: ["Traffic has officially lost its power over you. 😎", "You'll never forget a birthday or appointment again. 😂"]
    },
    {
        question: "Would you rather have to spend every birthday working or every birthday travelling?",
        options: ["WORK ON MY BIRTHDAY 💼", "TRAVEL ON MY BIRTHDAY ✈️"],
        reactions: ["Your birthday cake is now a desk decoration. 😭", "Every birthday becomes a new adventure. 😎"]
    },
    {
        question: "Would you rather have the ability to make people instantly understand your point or instantly understand their point?",
        options: ["THEY UNDERSTAND ME 🗣️", "I UNDERSTAND THEM 👂"],
        reactions: ["No more repeating yourself five times. 😂", "You have officially mastered listening. ❤️"]
    },
    {
        question: "Would you rather have a magic button that removes stress or one that adds motivation?",
        options: ["REMOVE STRESS 🧘", "ADD MOTIVATION 🔥"],
        reactions: ["Your shoulders can finally relax. 😭", "Your productivity is about to become frightening. 😂"]
    },
    {
        question: "Would you rather have to spend a week in a house with no mirrors or a week in a house with no clocks?",
        options: ["NO MIRRORS 🪞", "NO CLOCKS ⏰"],
        reactions: ["You'll have to trust that your outfit is doing its job. 😂", "Time is now just a suggestion. 😭"]
    },
    {
        question: "Would you rather always get the best deal when shopping or always get the best service wherever you go?",
        options: ["BEST SHOPPING DEALS 🛍️", "BEST SERVICE EVERYWHERE ⭐"],
        reactions: ["Your bargaining skills have become supernatural. 😎", "VIP treatment is now your everyday experience. 😂"]
    },
    {
        question: "Would you rather be able to instantly find a solution to a technical problem or instantly explain a complicated idea simply?",
        options: ["FIX TECH PROBLEMS 💻", "EXPLAIN COMPLEX IDEAS 🧠"],
        reactions: ["Every broken device is about to fear you. 😂", "You're the teacher everybody wishes they had. 😎"]
    },
    {
        question: "Would you rather have your own private chef or your own private gardener for life?",
        options: ["PRIVATE CHEF 👨‍🍳", "PRIVATE GARDENER 🌳"],
        reactions: ["Every meal is now a five-star experience. 😎", "Your surroundings will always look like paradise. 🌿"]
    },
    {
        question: "Would you rather be able to instantly forgive yourself or instantly stop worrying about the future?",
        options: ["FORGIVE MYSELF ❤️", "STOP WORRYING ABOUT THE FUTURE 🕊️"],
        reactions: ["You deserve the same grace you give everyone else. 🥹", "One day at a time. Peace looks good on you. ❤️"]
    },
    {
        question: "Would you rather have to give up your favourite sport or your favourite form of entertainment?",
        options: ["GIVE UP MY SPORT ⚽", "GIVE UP MY ENTERTAINMENT 🎬"],
        reactions: ["Your team will have to win without your support. 😭", "Your downtime is about to become very quiet. 💀"]
    },
    {
        question: "Would you rather be able to instantly find the perfect words for a difficult conversation or instantly know when to stay silent?",
        options: ["PERFECT WORDS 🗣️", "KNOW WHEN TO BE SILENT 🤐"],
        reactions: ["No more walking away wishing you'd said something better. 😎", "Sometimes silence really is the strongest response. 😂"]
    },
    {
        question: "Would you rather have an unlimited supply of clean water or an unlimited supply of clean energy?",
        options: ["UNLIMITED CLEAN WATER 💧", "UNLIMITED CLEAN ENERGY ⚡"],
        reactions: ["A basic necessity secured for everyone. ❤️", "A brighter, cleaner future just got closer. 🌍"]
    },
    {
        question: "Would you rather have a personal organiser for your home or a personal organiser for your digital life?",
        options: ["ORGANISE MY HOME 🏡", "ORGANISE MY DIGITAL LIFE 💻"],
        reactions: ["Everything finally has a place. What a feeling. 😎", "Your files, passwords and inbox are about to behave. 😂"]
    },
    {
        question: "Would you rather be able to instantly make a boring event fun or instantly make a stressful event peaceful?",
        options: ["MAKE BORING EVENTS FUN 🎉", "MAKE STRESSFUL EVENTS PEACEFUL 🧘"],
        reactions: ["You're now the official entertainment department. 😂", "Your presence is basically a calming soundtrack. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free petrol or free public transport?",
        options: ["FREE PETROL ⛽", "FREE PUBLIC TRANSPORT 🚌"],
        reactions: ["Your fuel budget just disappeared. 😎", "You can travel without checking your transport balance. 😂"]
    },
    {
        question: "Would you rather have to reveal your last three saved photos or your last three deleted messages?",
        options: ["SAVED PHOTOS 📸", "DELETED MESSAGES 💬"],
        reactions: ["Some screenshots are about to raise questions. 💀", "There's probably a reason those messages were deleted. 😭"]
    },
    {
        question: "Would you rather be able to instantly become fluent in any language or instantly become an expert in any subject?",
        options: ["FLUENT IN ANY LANGUAGE 🌍", "EXPERT IN ANY SUBJECT 🎓"],
        reactions: ["Borders and language barriers are no longer a problem. 😎", "Your knowledge is about to become dangerously impressive. 😂"]
    },
    {
        question: "Would you rather have a perfect morning routine or a perfect evening routine?",
        options: ["PERFECT MORNING ☀️", "PERFECT EVENING 🌙"],
        reactions: ["Your day starts with main-character energy. 😎", "Your nights are finally peaceful and organised. ❤️"]
    },
    {
        question: "Would you rather never have to search for your keys or never have to search for your phone?",
        options: ["NEVER LOSE KEYS 🔑", "NEVER LOSE PHONE 📱"],
        reactions: ["Your door will never keep you waiting again. 😂", "No more calling your own number from another phone. 😭"]
    },
    {
        question: "Would you rather have your own private cinema or your own private gaming room?",
        options: ["PRIVATE CINEMA 🎥", "PRIVATE GAMING ROOM 🎮"],
        reactions: ["Movie nights are about to become a lifestyle. 😎", "Your gaming setup is going to be legendary. 😂"]
    },
    {
        question: "Would you rather have to live in a city that never sleeps or a town where everything closes by 6 p.m.?",
        options: ["CITY THAT NEVER SLEEPS 🌃", "TOWN THAT CLOSES EARLY 🌄"],
        reactions: ["There's always something happening outside. 😂", "Your evenings are peaceful, but your errands need planning. 😭"]
    },
    {
        question: "Would you rather have an unlimited supply of notebooks or an unlimited supply of pens?",
        options: ["UNLIMITED NOTEBOOKS 📓", "UNLIMITED PENS 🖊️"],
        reactions: ["Every random thought is getting its own page. 😎", "You'll never borrow a pen and forget to return it again. 😂"]
    },
    {
        question: "Would you rather be able to instantly spot a bad deal or instantly negotiate a better deal?",
        options: ["SPOT BAD DEALS 🔍", "NEGOTIATE BETTER DEALS 🤝"],
        reactions: ["Nobody is tricking you with a fake discount again. 😎", "Your bargaining skills are about to become legendary. 😂"]
    },
    {
        question: "Would you rather have to live without a refrigerator or without a washing machine?",
        options: ["NO REFRIGERATOR 🧊", "NO WASHING MACHINE 🧺"],
        reactions: ["Your food storage strategy is about to become very creative. 😭", "Laundry day has become a full-time workout. 💀"]
    },
    {
        question: "Would you rather have your favourite author write your biography or your favourite director make a film about your life?",
        options: ["AUTHOR WRITES MY STORY 📖", "DIRECTOR MAKES MY FILM 🎬"],
        reactions: ["Your life story is getting the literary treatment. 😎", "Hollywood is about to dramatise your everyday decisions. 😂"]
    },
    {
        question: "Would you rather always know the right time to speak or always know the right time to walk away?",
        options: ["RIGHT TIME TO SPEAK 🗣️", "RIGHT TIME TO WALK AWAY 🚶"],
        reactions: ["Your words will always land when they matter. 😎", "Protecting your peace is a skill worth mastering. ❤️"]
    },
    {
        question: "Would you rather have to use a slow computer for the rest of your life or a slow phone for the rest of your life?",
        options: ["SLOW COMPUTER 💻", "SLOW PHONE 📱"],
        reactions: ["Every loading screen is now a test of character. 😭", "Even opening your messages requires patience. 💀"]
    },
    {
        question: "Would you rather be able to instantly make a stranger feel welcome or instantly make a friend feel appreciated?",
        options: ["WELCOME STRANGERS 🤗", "APPRECIATE FRIENDS ❤️"],
        reactions: ["You make new places feel less intimidating. That's special. ❤️", "Your friends are lucky to have someone who remembers them. 🥹"]
    },
    {
        question: "Would you rather have a guaranteed peaceful retirement or a guaranteed successful business?",
        options: ["PEACEFUL RETIREMENT 🌴", "SUCCESSFUL BUSINESS 📊"],
        reactions: ["Future you is already relaxing somewhere beautiful. 😎", "Your entrepreneurial dreams are getting a serious head start. 🔥"]
    },
    {
        question: "Would you rather have to wear a hat every day or carry an umbrella every day?",
        options: ["HAT EVERY DAY 🧢", "UMBRELLA EVERY DAY ☂️"],
        reactions: ["Your headwear collection is about to become iconic. 😂", "Rain or shine, you're always prepared. 😎"]
    },
    {
        question: "Would you rather be able to instantly identify every plant or every animal?",
        options: ["IDENTIFY EVERY PLANT 🌱", "IDENTIFY EVERY ANIMAL 🐾"],
        reactions: ["You can finally stop calling every green thing a flower. 😂", "Wildlife documentaries are now your personal expertise. 😎"]
    },
    {
        question: "Would you rather have to eat at the same restaurant forever or order the same meal forever?",
        options: ["SAME RESTAURANT 🍽️", "SAME MEAL 🍛"],
        reactions: ["At least the staff will know your order by heart. 😂", "Your taste buds are about to experience permanent repetition. 😭"]
    },
    {
        question: "Would you rather have a personal assistant who plans your holidays or one who plans your finances?",
        options: ["HOLIDAY PLANNER ✈️", "FINANCE PLANNER 💰"],
        reactions: ["Every vacation is about to be perfectly organised. 😎", "Your money finally has a proper roadmap. 😂"]
    },
    {
        question: "Would you rather always have the confidence to ask for help or the ability to solve everything alone?",
        options: ["ASK FOR HELP 🤝", "SOLVE EVERYTHING ALONE 🧠"],
        reactions: ["Knowing when to ask is a strength, not a weakness. ❤️", "Your independence is impressive, but don't forget to rest. 😎"]
    },
    {
        question: "Would you rather be able to instantly make any room smell amazing or instantly make any room look beautiful?",
        options: ["PERFECT SCENT 🌸", "PERFECT DESIGN 🛋️"],
        reactions: ["People will remember the atmosphere before they remember the room. 😂", "Your interior design skills are officially supernatural. 😎"]
    },
    {
        question: "Would you rather have to give up your favourite fruit or your favourite vegetable?",
        options: ["NO FAVOURITE FRUIT 🍉", "NO FAVOURITE VEGETABLE 🥦"],
        reactions: ["Your fruit bowl is going to feel incomplete. 😭", "Your meals have lost one of their best supporting actors. 😂"]
    },
    {
        question: "Would you rather have the ability to instantly make a good first impression or instantly repair a bad first impression?",
        options: ["PERFECT FIRST IMPRESSION ✨", "FIX A BAD FIRST IMPRESSION 🔄"],
        reactions: ["Every introduction is now a success story. 😎", "You've got a second chance button for awkward beginnings. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to museums or unlimited free access to amusement parks?",
        options: ["FREE MUSEUMS 🏛️", "FREE AMUSEMENT PARKS 🎢"],
        reactions: ["History, art and knowledge whenever you want. 😎", "Your inner child just got a lifetime pass. 😂"]
    },
    {
        question: "Would you rather always have a good night's sleep or always wake up in a good mood?",
        options: ["PERFECT SLEEP 😴", "PERFECT MOOD ☀️"],
        reactions: ["Your pillow is about to become your best friend. ❤️", "Even Monday mornings can't defeat you. 😂"]
    },
    {
        question: "Would you rather have to answer every question honestly or never be allowed to ask questions?",
        options: ["ANSWER HONESTLY 🗣️", "NEVER ASK QUESTIONS 🤐"],
        reactions: ["Your honesty is about to create some very interesting moments. 💀", "Curiosity has officially been put on mute. 😭"]
    },
    {
        question: "Would you rather have a personal chef who makes one perfect meal or one who makes ten average meals?",
        options: ["ONE PERFECT MEAL 🍽️", "TEN AVERAGE MEALS 🍲"],
        reactions: ["Quality over quantity. Your taste buds have standards. 😎", "Variety is the spice of life. Even if the food is just okay. 😂"]
    },
    {
        question: "Would you rather be able to instantly understand someone's sense of humour or instantly understand their love language?",
        options: ["UNDERSTAND THEIR HUMOUR 😂", "UNDERSTAND THEIR LOVE LANGUAGE ❤️"],
        reactions: ["You'll finally know exactly what makes them laugh. 😎", "No more guessing how someone wants to be loved. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free books or free travel experiences?",
        options: ["FREE BOOKS 📚", "FREE TRAVEL 🌍"],
        reactions: ["Your mind is about to travel without leaving home. 😎", "Your passport is about to become a historical document. 😂"]
    },
    {
        question: "Would you rather always have the courage to say no or always have the patience to say yes?",
        options: ["COURAGE TO SAY NO 🚫", "PATIENCE TO SAY YES 🤝"],
        reactions: ["Boundaries are looking good on you. 😎", "Your generosity is impressive, but remember yourself too. ❤️"]
    },
    {
        question: "Would you rather have a phone that takes perfect photos or one that never runs out of storage?",
        options: ["PERFECT CAMERA 📸", "UNLIMITED STORAGE 💾"],
        reactions: ["Every picture is about to look like a magazine cover. 😎", "Finally, no more deleting memories to install an app. 😂"]
    },
    {
        question: "Would you rather be able to instantly find a trustworthy mechanic or a trustworthy contractor?",
        options: ["TRUSTWORTHY MECHANIC 🚗", "TRUSTWORTHY CONTRACTOR 🏗️"],
        reactions: ["Your car will finally receive honest treatment. 😎", "Home repairs without suspicious extra charges. What a dream. 😂"]
    },
    {
        question: "Would you rather have to live without your favourite app for a year or without your favourite game for a year?",
        options: ["NO FAVOURITE APP 📱", "NO FAVOURITE GAME 🎮"],
        reactions: ["Your daily routine is about to change dramatically. 😭", "Your gaming skills are entering a long break. 💀"]
    },
    {
        question: "Would you rather be able to instantly make a decision without fear or instantly accept a decision without regret?",
        options: ["DECIDE WITHOUT FEAR 🔥", "ACCEPT WITHOUT REGRET 🕊️"],
        reactions: ["You're finally trusting yourself enough to move. 😎", "Peace comes from knowing you did your best. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free movie tickets or free restaurant meals?",
        options: ["FREE MOVIES 🎬", "FREE RESTAURANT MEALS 🍽️"],
        reactions: ["Every weekend is cinema night. 😎", "Your appetite has just secured a lifetime sponsorship. 😂"]
    },
    {
        question: "Would you rather always have the perfect playlist for every mood or the perfect outfit for every occasion?",
        options: ["PERFECT PLAYLIST 🎧", "PERFECT OUTFIT 👗"],
        reactions: ["Your soundtrack will always understand you. ❤️", "You'll never ask 'what should I wear?' again. 😎"]
    },
    {
        question: "Would you rather be able to instantly understand a complicated contract or instantly understand a complicated financial statement?",
        options: ["UNDERSTAND CONTRACTS 📄", "UNDERSTAND FINANCIAL STATEMENTS 📊"],
        reactions: ["No more signing things without knowing what they mean. 😎", "Your financial literacy just reached another level. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who never forgets anything or one who never makes mistakes?",
        options: ["NEVER FORGETS 🧠", "NEVER MAKES MISTAKES 🎯"],
        reactions: ["Your reminders are now handled by a memory machine. 😂", "Finally, someone who gets everything right the first time. 😎"]
    },
    {
        question: "Would you rather be able to instantly create a beautiful piece of art or instantly write a bestselling book?",
        options: ["CREATE AMAZING ART 🎨", "WRITE A BESTSELLER 📖"],
        reactions: ["Your creativity is about to become legendary. 😎", "Your name is going on the bestseller list. 😂"]
    },
    {
        question: "Would you rather have to spend a month with no air conditioning or a month with no internet?",
        options: ["NO AIR CONDITIONING 🥵", "NO INTERNET 🌐"],
        reactions: ["Your fan is about to become the most important person in your life. 😭", "You're about to rediscover life beyond the screen. 😂"]
    },
    {
        question: "Would you rather be able to instantly find the right mentor or instantly find the right business partner?",
        options: ["RIGHT MENTOR 🧑‍🏫", "RIGHT BUSINESS PARTNER 🤝"],
        reactions: ["One good mentor can change your entire direction. ❤️", "The right partnership can turn a big idea into reality. 😎"]
    },
    {
        question: "Would you rather have to use only public Wi-Fi or only mobile data for the rest of your life?",
        options: ["PUBLIC WI-FI 📶", "MOBILE DATA 📱"],
        reactions: ["You're going to become very familiar with café passwords. 😂", "Your data subscription is about to become a monthly budget line. 😭"]
    },
    {
        question: "Would you rather be able to instantly turn any bad day around or prevent any bad day from starting?",
        options: ["FIX A BAD DAY 🌈", "PREVENT A BAD DAY ☀️"],
        reactions: ["Even the worst mornings can't defeat your comeback. 😎", "Your calendar is about to become suspiciously peaceful. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free skincare products or free haircare products?",
        options: ["FREE SKINCARE ✨", "FREE HAIRCARE 💇"],
        reactions: ["Your bathroom shelf is about to become a beauty store. 😂", "Your hair routine is now sponsored for life. 😎"]
    },
    {
        question: "Would you rather always know what to say in an interview or always know what to say in a negotiation?",
        options: ["PERFECT INTERVIEW ANSWERS 💼", "PERFECT NEGOTIATION SKILLS 🤝"],
        reactions: ["Your next interview is about to become a conversation. 😎", "You're walking into every deal with confidence. 😂"]
    },
    {
        question: "Would you rather have to live in a house with no television or no refrigerator?",
        options: ["NO TELEVISION 📺", "NO REFRIGERATOR 🧊"],
        reactions: ["Your evenings are about to become very quiet. 😭", "Your food storage plans are about to get complicated. 💀"]
    },
    {
        question: "Would you rather be able to instantly learn from your mistakes or instantly prevent yourself from repeating them?",
        options: ["LEARN INSTANTLY 🧠", "NEVER REPEAT MISTAKES 🔄"],
        reactions: ["Every setback is now a fast-track lesson. 😎", "Character development just got a major upgrade. 😂"]
    },
    {
        question: "Would you rather have a personal chef who makes the best breakfast or a personal baker who makes the best desserts?",
        options: ["PERFECT BREAKFAST 🥞", "PERFECT DESSERTS 🍰"],
        reactions: ["Every morning starts with five-star energy. 😎", "Your sweet tooth has found its soulmate. 😂"]
    },
    {
        question: "Would you rather be able to instantly find the best solution for a family problem or a workplace problem?",
        options: ["SOLVE FAMILY PROBLEMS 👨‍👩‍👧‍👦", "SOLVE WORKPLACE PROBLEMS 🏢"],
        reactions: ["Your family group chat is about to appoint you mediator. 😂", "Your office is about to discover its secret problem-solver. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to a gym or unlimited free access to a swimming pool?",
        options: ["FREE GYM 🏋️", "FREE SWIMMING 🏊"],
        reactions: ["Your fitness goals just got a permanent home. 😎", "Every workout now feels like a holiday. 😂"]
    },
    {
        question: "Would you rather be able to instantly make a difficult person understand you or instantly understand a difficult person?",
        options: ["THEY UNDERSTAND ME 🗣️", "I UNDERSTAND THEM 🧠"],
        reactions: ["Finally, no more explaining the same thing ten times. 😭", "You might discover what's really behind their behaviour. ❤️"]
    },
    {
        question: "Would you rather always have the courage to start over or always have the discipline to keep going?",
        options: ["COURAGE TO START AGAIN 🔥", "DISCIPLINE TO CONTINUE 🎯"],
        reactions: ["A fresh start is sometimes the bravest move. ❤️", "Consistency is quietly building your future. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free notebooks or free stationery?",
        options: ["FREE NOTEBOOKS 📓", "FREE STATIONERY ✏️"],
        reactions: ["Your ideas will never run out of pages. 😎", "Your desk is about to look like a stationery shop. 😂"]
    },
    {
        question: "Would you rather be able to instantly recognise every accent or instantly imitate every accent?",
        options: ["RECOGNISE EVERY ACCENT 🌍", "IMITATE EVERY ACCENT 🎙️"],
        reactions: ["You'll know exactly where that voice is coming from. 😎", "Your next impression is going to confuse everybody. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who handles your shopping or one who handles your travel bookings?",
        options: ["SHOPPING ASSISTANT 🛍️", "TRAVEL ASSISTANT ✈️"],
        reactions: ["Your shopping list is now somebody else's responsibility. 😂", "Your next trip is going to be perfectly planned. 😎"]
    },
    {
        question: "Would you rather always have the perfect amount of free time or always have the perfect amount of energy?",
        options: ["PERFECT FREE TIME ⏳", "PERFECT ENERGY ⚡"],
        reactions: ["Your calendar finally has room for life. ❤️", "No more being tired before the day even starts. 😎"]
    },
    {
        question: "Would you rather be able to instantly find a lost document or instantly recover a deleted file?",
        options: ["FIND LOST DOCUMENTS 📄", "RECOVER DELETED FILES 💾"],
        reactions: ["Your folders are about to become a lot less stressful. 😂", "The recycle bin has officially become your best friend. 😎"]
    },
    {
        question: "Would you rather have to spend a year without sweets or a year without fast food?",
        options: ["NO SWEETS 🍬", "NO FAST FOOD 🍔"],
        reactions: ["Your sweet tooth is about to enter a difficult season. 😭", "Your favourite takeaway is going to miss you. 💀"]
    },
    {
        question: "Would you rather be able to instantly spot a great opportunity or instantly know how to make the most of one?",
        options: ["SPOT OPPORTUNITIES 👀", "MAXIMISE OPPORTUNITIES 📈"],
        reactions: ["You'll never overlook a golden chance again. 😎", "You're turning opportunities into actual results. 🔥"]
    },
    {
        question: "Would you rather have a personal photographer for every holiday or a personal chef for every holiday?",
        options: ["HOLIDAY PHOTOGRAPHER 📸", "HOLIDAY CHEF 🍽️"],
        reactions: ["Every trip will come with a perfect photo album. 😂", "Vacation meals are about to become unforgettable. 😎"]
    },
    {
        question: "Would you rather never have to deal with spam calls or never have to deal with spam emails?",
        options: ["NO SPAM CALLS 📵", "NO SPAM EMAILS 📧"],
        reactions: ["Your phone can finally ring without suspicious energy. 😂", "Your inbox is about to become a peaceful place. 😎"]
    },
    {
        question: "Would you rather always know when to take a risk or always know when to play it safe?",
        options: ["KNOW WHEN TO RISK IT 🎲", "KNOW WHEN TO PLAY SAFE 🛡️"],
        reactions: ["Your bold moves will finally have perfect timing. 😎", "You understand that protecting what you have matters too. ❤️"]
    },
    {
        question: "Would you rather be able to instantly make a boring conversation interesting or instantly end an awkward conversation politely?",
        options: ["MAKE IT INTERESTING 😂", "END IT POLITELY 🚪"],
        reactions: ["You're now the official conversation rescue team. 😎", "You've mastered the art of a graceful escape. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free books or free magazines?",
        options: ["FREE BOOKS 📚", "FREE MAGAZINES 📰"],
        reactions: ["Your reading list is about to become endless. 😎", "You'll always have something interesting to flip through. 😂"]
    },
    {
        question: "Would you rather be able to instantly organise a successful event or instantly resolve a disagreement between two people?",
        options: ["ORGANISE GREAT EVENTS 🎉", "RESOLVE DISAGREEMENTS 🤝"],
        reactions: ["Your events will run smoother than a luxury hotel. 😎", "You've become the unofficial peace ambassador. ❤️"]
    },
    {
        question: "Would you rather have a house that is always cool or a house that is always warm?",
        options: ["ALWAYS COOL ❄️", "ALWAYS WARM 🔥"],
        reactions: ["You can finally enjoy the heat without suffering. 😎", "Cold mornings will never win against your cosy home. ❤️"]
    },
    {
        question: "Would you rather have to give up all fizzy drinks or all fruit juice?",
        options: ["NO FIZZY DRINKS 🥤", "NO FRUIT JUICE 🍊"],
        reactions: ["The bubbles are saying their final goodbye. 😭", "Your breakfast table is about to lose its favourite guest. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who always tells you the truth or one who always protects your feelings?",
        options: ["ALWAYS TELL THE TRUTH 🗣️", "ALWAYS PROTECT MY FEELINGS ❤️"],
        reactions: ["You asked for honesty. Prepare yourself. 😂", "Sometimes kindness is exactly what you need. 🥹"]
    },
    {
        question: "Would you rather instantly become an excellent public speaker or an excellent writer?",
        options: ["PUBLIC SPEAKER 🎤", "WRITER ✍️"],
        reactions: ["Every room is about to hear what you have to say. 😎", "Your words will reach people long after you've written them. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every streaming service or every music service?",
        options: ["ALL STREAMING SERVICES 🎬", "ALL MUSIC SERVICES 🎧"],
        reactions: ["Your watchlist has officially become impossible to finish. 😂", "Your playlist is about to contain the entire music industry. 😎"]
    },
    {
        question: "Would you rather be able to instantly spot a good leader or instantly become a good leader?",
        options: ["RECOGNISE GOOD LEADERS 👀", "BECOME A GOOD LEADER 👑"],
        reactions: ["You'll know who deserves your trust and respect. 😎", "People are about to look to you for direction. 🔥"]
    },
    {
        question: "Would you rather have a lifetime supply of free stationery or free office equipment?",
        options: ["FREE STATIONERY ✏️", "FREE OFFICE EQUIPMENT 💻"],
        reactions: ["Your pens and notebooks will never run out. 😂", "Your home office is about to look like a tech company. 😎"]
    },
    {
        question: "Would you rather always have the perfect response to criticism or the perfect response to compliments?",
        options: ["HANDLE CRITICISM WELL 🧠", "HANDLE COMPLIMENTS WELL 😊"],
        reactions: ["Feedback will never catch you off guard again. 😎", "No more awkwardly rejecting a nice compliment. 😂"]
    },
    {
        question: "Would you rather have to spend every weekend outdoors or every weekend indoors?",
        options: ["OUTDOORS 🌳", "INDOORS 🏠"],
        reactions: ["Your weekends are about to become adventures. 😎", "Comfort, snacks and absolutely no unnecessary movement. 😂"]
    },
    {
        question: "Would you rather be able to instantly learn any dance or instantly learn any sport?",
        options: ["MASTER ANY DANCE 💃", "MASTER ANY SPORT ⚽"],
        reactions: ["The dance floor is officially your territory. 😂", "Every game is about to become unfair. 😎"]
    },
    {
        question: "Would you rather have a personal stylist who picks your outfits or a personal chef who picks your meals?",
        options: ["STYLIST PICKS MY OUTFITS 👗", "CHEF PICKS MY MEALS 🍽️"],
        reactions: ["Your wardrobe is finally getting professional direction. 😎", "Your meals are now a surprise every day. 😂"]
    },
    {
        question: "Would you rather always know when someone needs help or always know when someone needs space?",
        options: ["KNOW WHEN TO HELP 🤝", "KNOW WHEN TO GIVE SPACE 🕊️"],
        reactions: ["You notice the people who need someone in their corner. ❤️", "You understand that care sometimes means stepping back. ❤️"]
    },
    {
        question: "Would you rather have to use only one social media platform or use no social media at all?",
        options: ["ONE PLATFORM ONLY 📱", "NO SOCIAL MEDIA 🚫"],
        reactions: ["Choose carefully. Your digital personality depends on it. 😂", "You've officially escaped the endless scrolling cycle. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to a world-class university or a world-class business mentor?",
        options: ["WORLD-CLASS UNIVERSITY 🎓", "WORLD-CLASS MENTOR 🤝"],
        reactions: ["Your education journey just got an incredible upgrade. 😎", "One good mentor could save you years of trial and error. ❤️"]
    },
    {
        question: "Would you rather be able to instantly make any room brighter or instantly make any room quieter?",
        options: ["BRIGHTER ROOMS 💡", "QUIETER ROOMS 🤫"],
        reactions: ["Every gloomy corner is about to get a makeover. 😎", "Peace and quiet are now available on demand. 😂"]
    },
    {
        question: "Would you rather never have to iron clothes or never have to buy new clothes?",
        options: ["NO IRONING 👔", "NO CLOTHES SHOPPING 🛍️"],
        reactions: ["Wrinkles are no longer part of your daily struggle. 😂", "Your wallet is celebrating this decision. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free pizza or free burgers?",
        options: ["FREE PIZZA 🍕", "FREE BURGERS 🍔"],
        reactions: ["Every Friday is officially pizza night. 😎", "Your burger cravings have secured permanent funding. 😂"]
    },
    {
        question: "Would you rather be able to instantly solve any family disagreement or any friendship disagreement?",
        options: ["FAMILY PEACE 👨‍👩‍👧‍👦", "FRIENDSHIP PEACE 🫂"],
        reactions: ["The family group chat is about to experience a miracle. 😂", "Your friendship circle just got a professional mediator. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who plans your daily schedule or one who manages your monthly budget?",
        options: ["DAILY SCHEDULE 📅", "MONTHLY BUDGET 💰"],
        reactions: ["Your days are about to run like a well-managed company. 😎", "Your money is finally getting a proper plan. 😂"]
    },
    {
        question: "Would you rather be able to instantly find your purpose or instantly find your passion?",
        options: ["FIND MY PURPOSE 🧭", "FIND MY PASSION 🔥"],
        reactions: ["Clarity can change the direction of your whole life. ❤️", "You finally know what makes you feel alive. 😎"]
    },
    {
        question: "Would you rather have to give up your favourite season or your favourite day of the week?",
        options: ["LOSE MY FAVOURITE SEASON 🌦️", "LOSE MY FAVOURITE DAY 📆"],
        reactions: ["The weather will never feel quite the same. 🥲", "Your weekly routine has lost its highlight. 😭"]
    },
    {
        question: "Would you rather have unlimited free access to every online course or every professional certification?",
        options: ["ALL ONLINE COURSES 🎓", "ALL CERTIFICATIONS 📜"],
        reactions: ["Your learning journey is about to become unstoppable. 😎", "Your CV is about to need extra pages. 😂"]
    },
    {
        question: "Would you rather be able to instantly tell when someone is genuinely happy or genuinely unhappy?",
        options: ["SPOT GENUINE HAPPINESS 😊", "SPOT HIDDEN UNHAPPINESS 🥺"],
        reactions: ["You notice the little moments that make people glow. ❤️", "You might become the person who checks in at the right time. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free shoes or free bags?",
        options: ["FREE SHOES 👟", "FREE BAGS 👜"],
        reactions: ["Your shoe rack is about to become a museum. 😂", "You will never run out of ways to carry your things. 😎"]
    },
    {
        question: "Would you rather always know the best way to save money or the best way to earn more money?",
        options: ["MASTER SAVING 💰", "MASTER EARNING 📈"],
        reactions: ["Your future self will appreciate every little decision. 😎", "Your income streams are about to multiply. 🔥"]
    },
    {
        question: "Would you rather be able to instantly find a reliable babysitter or a reliable housekeeper?",
        options: ["RELIABLE BABYSITTER 👶", "RELIABLE HOUSEKEEPER 🧹"],
        reactions: ["Parents everywhere are about to ask for your secret. 😂", "Your home will finally run without constant reminders. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free flowers or free chocolate?",
        options: ["FREE FLOWERS 💐", "FREE CHOCOLATE 🍫"],
        reactions: ["Every day is about to look like a romantic occasion. ❤️", "Your sweet tooth has officially secured lifetime benefits. 😂"]
    },
    {
        question: "Would you rather always know when to take a break or always know when to push harder?",
        options: ["KNOW WHEN TO REST 🧘", "KNOW WHEN TO PUSH 🔥"],
        reactions: ["Rest is productive too. Your body says thank you. ❤️", "Your ambition is about to meet its match. 😎"]
    },
    {
        question: "Would you rather be able to instantly make a good decision under pressure or instantly recover from a bad decision?",
        options: ["DECIDE WELL UNDER PRESSURE 🎯", "RECOVER FROM BAD DECISIONS 🔄"],
        reactions: ["Pressure has officially become your comfort zone. 😎", "You always find a way to bounce back. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free airline tickets or free hotel stays?",
        options: ["FREE AIRLINE TICKETS ✈️", "FREE HOTEL STAYS 🏨"],
        reactions: ["Your travel bucket list is about to become reality. 😎", "You can check into comfort wherever life takes you. 😂"]
    },
    {
        question: "Would you rather have to live without your favourite musician or your favourite actor?",
        options: ["NO FAVOURITE MUSICIAN 🎤", "NO FAVOURITE ACTOR 🎬"],
        reactions: ["Your playlist will never feel quite the same. 😭", "Your favourite films just lost their biggest reason to exist. 💀"]
    },
    {
        question: "Would you rather have a personal assistant who handles all your errands or one who handles all your paperwork?",
        options: ["ERRANDS ASSISTANT 🛒", "PAPERWORK ASSISTANT 📑"],
        reactions: ["Your weekends are officially yours again. 😎", "Forms and documents can no longer threaten your peace. 😂"]
    },
    {
        question: "Would you rather always have the courage to pursue your dreams or always have the resources to pursue them?",
        options: ["COURAGE TO PURSUE DREAMS 🔥", "RESOURCES TO PURSUE DREAMS 💰"],
        reactions: ["The first step is often the hardest. You've got this. ❤️", "Your ideas finally have the support they deserve. 😎"]
    },
    {
        question: "Would you rather be able to instantly find a good solution to a money problem or a relationship problem?",
        options: ["SOLVE MONEY PROBLEMS 💰", "SOLVE RELATIONSHIP PROBLEMS ❤️"],
        reactions: ["Your bank account is finally getting some breathing room. 😎", "Your heart and your conversations are getting a much-needed upgrade. 🥹"]
    },
    {
        question: "Would you rather have a home that is always organised or a schedule that is always organised?",
        options: ["ORGANISED HOME 🏡", "ORGANISED SCHEDULE 📅"],
        reactions: ["Everything has a place and life feels lighter. 😎", "Your days are finally working with you, not against you. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every country or every city in your own country?",
        options: ["VISIT EVERY COUNTRY 🌍", "EXPLORE EVERY LOCAL CITY 🗺️"],
        reactions: ["The whole world is officially on your itinerary. 😎", "There is so much to discover closer to home. ❤️"]
    },
    {
        question: "Would you rather have to give up your favourite snack or your favourite meal?",
        options: ["NO FAVOURITE SNACK 🍿", "NO FAVOURITE MEAL 🍛"],
        reactions: ["Your little treats will be deeply missed. 😭", "That's not a sacrifice. That's a food heartbreak. 💀"]
    },
    {
        question: "Would you rather always know when to speak up or always know when to let something go?",
        options: ["SPEAK UP 🗣️", "LET IT GO 🕊️"],
        reactions: ["Your voice deserves to be heard. 😎", "Not every battle deserves your energy. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who remembers every deadline or one who reminds you of every opportunity?",
        options: ["REMEMBER DEADLINES ⏰", "REMIND ME OF OPPORTUNITIES 👀"],
        reactions: ["No more last-minute submissions. Your future is safe. 😂", "Your next big break might arrive with a reminder notification. 😎"]
    },
    {
        question: "Would you rather be able to instantly make someone feel included or instantly make someone feel confident?",
        options: ["MAKE PEOPLE FEEL INCLUDED 🤗", "MAKE PEOPLE FEEL CONFIDENT 🔥"],
        reactions: ["You make sure nobody feels like an outsider. ❤️", "You're helping people see what they're capable of. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to a world-class spa or a world-class resort?",
        options: ["FREE SPA ACCESS 💆", "FREE RESORT ACCESS 🏝️"],
        reactions: ["Your stress levels are about to become a distant memory. 😎", "Every holiday is now a luxury escape. 😂"]
    },
    {
        question: "Would you rather always have the perfect response to an insult or the perfect response to an awkward compliment?",
        options: ["PERFECT INSULT RESPONSE 🗣️", "PERFECT COMPLIMENT RESPONSE 😊"],
        reactions: ["Nobody is catching you off guard again. 😂", "You'll finally know how to say thank you without panicking. 😭"]
    },
    {
        question: "Would you rather be able to instantly find a job you love or instantly build a business you love?",
        options: ["DREAM JOB 💼", "DREAM BUSINESS 🚀"],
        reactions: ["Work finally feels like something you want to wake up for. ❤️", "Your ideas are about to become something real. 🔥"]
    },
    {
        question: "Would you rather have to give up your favourite sport to watch or your favourite sport to play?",
        options: ["STOP WATCHING ⚽", "STOP PLAYING 🏀"],
        reactions: ["Your team will have to win without your commentary. 😂", "Your competitive side is about to miss the action. 😭"]
    },
    {
        question: "Would you rather be able to instantly understand any accent or instantly understand any handwriting?",
        options: ["UNDERSTAND EVERY ACCENT 🗣️", "READ EVERY HANDWRITING ✍️"],
        reactions: ["No more asking people to repeat themselves. 😎", "Doctors' prescriptions are no longer mysterious documents. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who always finds the cheapest option or one who always finds the highest-quality option?",
        options: ["CHEAPEST OPTION 💸", "BEST QUALITY ⭐"],
        reactions: ["Your budget is about to become extremely proud of you. 😂", "You pay for quality and never look back. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free internet or free mobile phone upgrades?",
        options: ["FREE INTERNET 🌐", "FREE PHONE UPGRADES 📱"],
        reactions: ["Your connection will never have to beg for data again. 😎", "Your phone collection is about to become a tech museum. 😂"]
    },
    {
        question: "Would you rather always have the energy to exercise or always have the motivation to study?",
        options: ["ENERGY TO EXERCISE 🏃", "MOTIVATION TO STUDY 📚"],
        reactions: ["Your fitness goals are finally meeting their match. 😎", "Your books are about to become your closest friends. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who handles difficult conversations or one who handles difficult decisions?",
        options: ["HANDLE CONVERSATIONS 🗣️", "HANDLE DECISIONS 🧠"],
        reactions: ["You have officially outsourced awkwardness. 😂", "Someone else is carrying the mental load. 😎"]
    },
    {
        question: "Would you rather have to live in a world without birthdays or a world without holidays?",
        options: ["NO BIRTHDAYS 🎂", "NO HOLIDAYS 🎉"],
        reactions: ["No cake, no candles, no birthday attention. Tragic. 😭", "The calendar has officially become your enemy. 💀"]
    },
    {
        question: "Would you rather be able to instantly create a viral video or instantly create a successful product?",
        options: ["VIRAL VIDEO 📹", "SUCCESSFUL PRODUCT 🚀"],
        reactions: ["Your notifications are about to become uncontrollable. 😂", "You've built something people genuinely want. 😎"]
    },
    {
        question: "Would you rather always have the perfect words for a job interview or the perfect questions for a job interview?",
        options: ["PERFECT ANSWERS 💼", "PERFECT QUESTIONS ❓"],
        reactions: ["The interviewer is about to be impressed. 😎", "You're interviewing the company right back. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who handles your social media or one who handles your emails?",
        options: ["SOCIAL MEDIA ASSISTANT 📱", "EMAIL ASSISTANT 📧"],
        reactions: ["Your online presence is about to become a full-time operation. 😎", "Your inbox is finally getting the attention it deserves. 😂"]
    },
    {
        question: "Would you rather be able to instantly tell when someone is joking or instantly tell when someone is serious?",
        options: ["SPOT JOKES 😂", "SPOT SERIOUSNESS 👀"],
        reactions: ["No more laughing at things that weren't jokes. 😭", "You'll know exactly when the conversation has changed. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free books or free music concerts?",
        options: ["FREE BOOKS 📚", "FREE CONCERTS 🎤"],
        reactions: ["Your imagination is about to travel everywhere. 😎", "Live music and unforgettable nights forever. ❤️"]
    },
    {
        question: "Would you rather have to give up your favourite restaurant or your favourite clothing brand?",
        options: ["LOSE MY RESTAURANT 🍽️", "LOSE MY CLOTHING BRAND 👕"],
        reactions: ["Your favourite meal is now a beautiful memory. 😭", "Your wardrobe is about to start a new chapter. 😂"]
    },
    {
        question: "Would you rather always know when to save money or when to spend money?",
        options: ["KNOW WHEN TO SAVE 🏦", "KNOW WHEN TO SPEND 🛍️"],
        reactions: ["Your future financial self is already grateful. 😎", "No more buyer's remorse. Every purchase has a purpose. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who plans every birthday or one who plans every holiday?",
        options: ["BIRTHDAY PLANNER 🎂", "HOLIDAY PLANNER ✈️"],
        reactions: ["Every celebration will be unforgettable. ❤️", "Your trips are about to become perfectly planned adventures. 😎"]
    },
    {
        question: "Would you rather be able to instantly learn from other people's experiences or instantly predict the outcome of your own choices?",
        options: ["LEARN FROM OTHERS 🧠", "PREDICT MY CHOICES 🔮"],
        reactions: ["You can skip some of life's unnecessary lessons. 😎", "Your decisions are about to come with spoilers. 😂"]
    },
    {
        question: "Would you rather have to spend a month without your favourite food or a month without your favourite drink?",
        options: ["NO FAVOURITE FOOD 🍔", "NO FAVOURITE DRINK 🥤"],
        reactions: ["Your cravings are about to become very dramatic. 😭", "Your usual refreshment is officially on leave. 😂"]
    },
    {
        question: "Would you rather be able to instantly make any stranger smile or instantly make any friend laugh?",
        options: ["MAKE STRANGERS SMILE 😊", "MAKE FRIENDS LAUGH 😂"],
        reactions: ["A little kindness can change someone's whole day. ❤️", "Your friendship circle is never having a dull moment. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to a luxury hotel or a luxury cruise?",
        options: ["LUXURY HOTEL 🏨", "LUXURY CRUISE 🚢"],
        reactions: ["Room service and comfort whenever you want. 😎", "You're taking your holidays to the open sea. 😂"]
    },
    {
        question: "Would you rather always know the right moment to invest or the right moment to start a business?",
        options: ["RIGHT INVESTMENT TIMING 📈", "RIGHT BUSINESS TIMING 🚀"],
        reactions: ["Patience and timing could make all the difference. 😎", "Your entrepreneurial instincts are about to be tested. 🔥"]
    },
    {
        question: "Would you rather have a personal assistant who manages your calendar or one who manages your contacts?",
        options: ["CALENDAR MANAGER 📅", "CONTACT MANAGER 📇"],
        reactions: ["Your schedule is finally under control. 😂", "You'll never forget who you promised to call again. 😎"]
    },
    {
        question: "Would you rather be able to instantly make any difficult task enjoyable or any boring task quick?",
        options: ["MAKE HARD TASKS FUN 🎉", "MAKE BORING TASKS QUICK ⚡"],
        reactions: ["Even the toughest work becomes an adventure. 😂", "Your least favourite chores are about to disappear in seconds. 😎"]
    },
    {
        question: "Would you rather have to live without your favourite sport or without your favourite hobby?",
        options: ["NO FAVOURITE SPORT ⚽", "NO FAVOURITE HOBBY 🎨"],
        reactions: ["Your team will have to play without your support. 😭", "Your free time has officially lost its favourite activity. 🥲"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh fruit or free vegetables?",
        options: ["FREE FRUIT 🍓", "FREE VEGETABLES 🥦"],
        reactions: ["Your fruit bowl is about to become a rainbow. 😎", "Your kitchen is about to become a nutritionist's dream. 😂"]
    },
    {
        question: "Would you rather always have the confidence to speak in public or the confidence to approach anyone?",
        options: ["PUBLIC SPEAKING CONFIDENCE 🎤", "APPROACH ANYONE CONFIDENTLY 🤝"],
        reactions: ["The stage is yours. Go make your point. 😎", "No more overthinking that first hello. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who never says no or one who always challenges your ideas?",
        options: ["ALWAYS SAYS YES 👍", "CHALLENGES MY IDEAS 🧠"],
        reactions: ["Everything gets done, but who's checking your blind spots? 😂", "Your ideas are about to get stronger through honest feedback. 😎"]
    },
    {
        question: "Would you rather be able to instantly find the perfect gift for anyone or instantly know what anyone wants?",
        options: ["PERFECT GIFT FINDER 🎁", "KNOW WHAT PEOPLE WANT 👀"],
        reactions: ["Gift-giving season will never stress you again. 😎", "You have officially unlocked mind-reading without the awkwardness. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to a private jet or a luxury yacht?",
        options: ["PRIVATE JET ✈️", "LUXURY YACHT 🛥️"],
        reactions: ["Airport queues are now somebody else's problem. 😎", "Your weekends are about to be spent on the water. 😂"]
    },
    {
        question: "Would you rather be able to instantly recover your confidence after rejection or instantly stop overthinking after making a mistake?",
        options: ["RECOVER AFTER REJECTION ❤️", "STOP OVERTHINKING MISTAKES 🧠"],
        reactions: ["Rejection doesn't get to define your worth. Keep going. ❤️", "Your mind deserves a break from replaying everything. 🥹"]
    },
    {
        question: "Would you rather have a home with a private gym or a private swimming pool?",
        options: ["PRIVATE GYM 🏋️", "PRIVATE POOL 🏊"],
        reactions: ["Your fitness goals now have a permanent address. 😎", "A quick swim whenever you want? That's luxury. 😂"]
    },
    {
        question: "Would you rather always know the best way to manage your time or the best way to manage your money?",
        options: ["MASTER MY TIME ⏳", "MASTER MY MONEY 💰"],
        reactions: ["Your days are about to become much more intentional. 😎", "Your finances are finally getting the strategy they deserve. 😂"]
    },
    {
        question: "Would you rather be able to instantly make someone feel heard or instantly make someone feel valued?",
        options: ["MAKE PEOPLE FEEL HEARD 👂", "MAKE PEOPLE FEEL VALUED ❤️"],
        reactions: ["Sometimes listening is the greatest gift. 🥹", "People will remember how you made them feel. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who handles your travel or one who handles your household bills?",
        options: ["TRAVEL ASSISTANT ✈️", "BILL-PAYING ASSISTANT 🧾"],
        reactions: ["Your next adventure is already being planned. 😎", "Due dates and late fees have officially lost their power. 😂"]
    },
    {
        question: "Would you rather have to live without your favourite type of music or your favourite type of film?",
        options: ["NO FAVOURITE MUSIC 🎧", "NO FAVOURITE FILMS 🎬"],
        reactions: ["Your playlist is about to lose its identity. 😭", "Your movie nights will never be quite the same. 💀"]
    },
    {
        question: "Would you rather always know when to take a chance or always know when to walk away?",
        options: ["TAKE THE CHANCE 🎲", "WALK AWAY 🕊️"],
        reactions: ["Fortune favours the brave, but choose wisely. 😎", "Walking away can be the strongest decision. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free coffee or free tea?",
        options: ["FREE COFFEE ☕", "FREE TEA 🍵"],
        reactions: ["Your mornings have officially secured premium fuel. 😎", "Your peaceful tea moments are now guaranteed. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who writes all your messages or one who makes all your phone calls?",
        options: ["WRITE MY MESSAGES ✍️", "MAKE MY PHONE CALLS 📞"],
        reactions: ["Every text is about to sound professionally composed. 😂", "You can finally avoid those awkward phone conversations. 😎"]
    },
    {
        question: "Would you rather always have a clear goal or always have a clear plan?",
        options: ["CLEAR GOALS 🎯", "CLEAR PLAN 🗺️"],
        reactions: ["Knowing what you want is a powerful place to start. ❤️", "A good plan makes the journey feel possible. 😎"]
    },
    {
        question: "Would you rather be able to instantly learn any recipe or instantly cook any recipe perfectly?",
        options: ["LEARN ANY RECIPE 📖", "COOK ANY RECIPE PERFECTLY 🍳"],
        reactions: ["Your cookbook is about to become enormous. 😂", "Your kitchen is now a five-star restaurant. 😎"]
    },
    {
        question: "Would you rather have to spend every holiday with your friends or every holiday with your family?",
        options: ["FRIENDS EVERY HOLIDAY 🫂", "FAMILY EVERY HOLIDAY 👨‍👩‍👧‍👦"],
        reactions: ["The memories will be chaotic, but unforgettable. 😂", "Family traditions are about to become your favourite thing. ❤️"]
    },
    {
        question: "Would you rather be able to instantly recognise a great opportunity or instantly create one?",
        options: ["RECOGNISE OPPORTUNITIES 👀", "CREATE OPPORTUNITIES 🚀"],
        reactions: ["You'll know a good thing when it comes your way. 😎", "You don't wait for doors to open. You build them. 🔥"]
    },
    {
        question: "Would you rather have unlimited free access to every gym in the world or every library in the world?",
        options: ["EVERY GYM 🏋️", "EVERY LIBRARY 📚"],
        reactions: ["Your fitness journey just went international. 😎", "A lifetime of knowledge is now within reach. ❤️"]
    },
    {
        question: "Would you rather never have to worry about your phone storage or your laptop storage?",
        options: ["PHONE STORAGE 📱", "LAPTOP STORAGE 💻"],
        reactions: ["Your gallery can finally keep all those screenshots. 😂", "Your downloads folder can become a historical archive. 💀"]
    },
    {
        question: "Would you rather have a personal assistant who finds you new friends or one who finds you new business opportunities?",
        options: ["NEW FRIENDS 🫂", "BUSINESS OPPORTUNITIES 📈"],
        reactions: ["Your social circle is about to become very interesting. 😂", "Your next big idea might be one introduction away. 😎"]
    },
    {
        question: "Would you rather be able to instantly understand why someone is upset or instantly know how to make them feel better?",
        options: ["UNDERSTAND THEIR PAIN 🧠", "KNOW HOW TO HELP ❤️"],
        reactions: ["Empathy starts with understanding. That's powerful. ❤️", "You've become the person people need in difficult moments. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free pizza or free ice cream?",
        options: ["FREE PIZZA 🍕", "FREE ICE CREAM 🍦"],
        reactions: ["Your dinner plans are sorted for the rest of your life. 😎", "Every difficult day now has a sweet solution. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who organises your wardrobe or one who organises your kitchen?",
        options: ["WARDROBE ORGANISER 👗", "KITCHEN ORGANISER 🍽️"],
        reactions: ["Your outfits are finally going to have a proper home. 😎", "Your kitchen drawers will never experience chaos again. 😂"]
    },
    {
        question: "Would you rather always know when someone is genuinely interested in you or genuinely respects you?",
        options: ["KNOW WHO LIKES ME ❤️", "KNOW WHO RESPECTS ME 🤝"],
        reactions: ["No more decoding mixed signals. 😭", "Respect is a powerful thing to know you have. ❤️"]
    },
    {
        question: "Would you rather have to live without online banking or without online shopping?",
        options: ["NO ONLINE BANKING 🏦", "NO ONLINE SHOPPING 🛍️"],
        reactions: ["Your bank branch is about to see a lot more of you. 😂", "Your shopping cart has officially been retired. 😭"]
    },
    {
        question: "Would you rather have the ability to instantly solve a difficult maths problem or instantly write a perfect essay?",
        options: ["SOLVE ANY MATHS PROBLEM ➗", "WRITE PERFECT ESSAYS ✍️"],
        reactions: ["Numbers can no longer intimidate you. 😎", "Your assignment deadlines are about to become harmless. 😂"]
    },
    {
        question: "Would you rather always have someone to celebrate your wins with or someone to support you through your losses?",
        options: ["CELEBRATE MY WINS 🎉", "SUPPORT ME THROUGH LOSSES ❤️"],
        reactions: ["Good news deserves good company. 🥹", "The right support makes difficult days easier. ❤️"]
    },
    {
        question: "Would you rather have to spend a month without your favourite website or a month without your favourite app?",
        options: ["NO FAVOURITE WEBSITE 🌐", "NO FAVOURITE APP 📱"],
        reactions: ["Your bookmarks are about to become useless. 😭", "That familiar icon is going to be deeply missed. 😂"]
    },
    {
        question: "Would you rather be able to instantly spot a great idea or instantly turn a great idea into reality?",
        options: ["SPOT GREAT IDEAS 💡", "MAKE IDEAS REAL 🚀"],
        reactions: ["Your mind is about to become an opportunity detector. 😎", "Dreaming is good. Building is even better. 🔥"]
    },
    {
        question: "Would you rather have unlimited free access to every restaurant in your city or every café in your city?",
        options: ["ALL RESTAURANTS 🍽️", "ALL CAFÉS ☕"],
        reactions: ["Your food adventures are about to become legendary. 😂", "Coffee dates and quiet corners for life. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who handles all your reminders or one who handles all your research?",
        options: ["REMINDER ASSISTANT ⏰", "RESEARCH ASSISTANT 🔎"],
        reactions: ["You'll never forget an important task again. 😎", "Every question you have is about to get a proper answer. 😂"]
    },
    {
        question: "Would you rather always have the confidence to negotiate your salary or the confidence to ask for a promotion?",
        options: ["NEGOTIATE MY SALARY 💰", "ASK FOR A PROMOTION 📈"],
        reactions: ["Know your worth and say it with confidence. 😎", "Your next career move is waiting for that conversation. 🔥"]
    },
    {
        question: "Would you rather be able to instantly make a good impression online or in person?",
        options: ["ONLINE IMPRESSION 💻", "IN-PERSON IMPRESSION 🤝"],
        reactions: ["Your digital presence is about to become unforgettable. 😎", "Your real-life energy is doing all the talking. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh bread or free pastries?",
        options: ["FREE BREAD 🍞", "FREE PASTRIES 🥐"],
        reactions: ["Your breakfast table will never be empty. 😎", "Every morning is now a bakery experience. 😂"]
    },
    {
        question: "Would you rather have to give up your favourite messaging app or your favourite video platform?",
        options: ["NO MESSAGING APP 💬", "NO VIDEO PLATFORM 📺"],
        reactions: ["Your conversations are about to find a new home. 😭", "Your watch history is officially becoming a memory. 💀"]
    },
    {
        question: "Would you rather always know what to do next or always know what not to do?",
        options: ["KNOW MY NEXT STEP 🧭", "KNOW WHAT TO AVOID 🚫"],
        reactions: ["Clarity makes moving forward so much easier. ❤️", "Avoiding the wrong move can save you a lot of trouble. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your social calendar or your work calendar?",
        options: ["SOCIAL CALENDAR 🎉", "WORK CALENDAR 💼"],
        reactions: ["Your social life is about to become perfectly organised. 😂", "No more missed meetings or forgotten deadlines. 😎"]
    },
    {
        question: "Would you rather have to live without your favourite dessert or your favourite breakfast?",
        options: ["NO FAVOURITE DESSERT 🍰", "NO FAVOURITE BREAKFAST 🥞"],
        reactions: ["Your sweet ending has officially disappeared. 😭", "Your mornings will never taste the same. 💀"]
    },
    {
        question: "Would you rather be able to instantly make someone feel confident or instantly make someone feel understood?",
        options: ["BUILD THEIR CONFIDENCE 🔥", "MAKE THEM FEEL UNDERSTOOD ❤️"],
        reactions: ["A little encouragement can change someone's entire day. 🥹", "Being understood is one of the best feelings in the world. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online newspaper or every online magazine?",
        options: ["ALL NEWSPAPERS 📰", "ALL MAGAZINES 📖"],
        reactions: ["You'll never miss what's happening in the world. 😎", "Your interests are about to have unlimited reading material. 😂"]
    },
    {
        question: "Would you rather always have the ability to stay calm under pressure or the ability to think clearly under pressure?",
        options: ["STAY CALM 🧘", "THINK CLEARLY 🧠"],
        reactions: ["Nothing gets to shake your peace. 😎", "Your mind stays sharp when things get difficult. 🔥"]
    },
    {
        question: "Would you rather have a lifetime supply of free movie snacks or free cinema tickets?",
        options: ["FREE MOVIE SNACKS 🍿", "FREE CINEMA TICKETS 🎟️"],
        reactions: ["The popcorn never ends. This is the dream. 😂", "Every new release is officially on your calendar. 😎"]
    },
    {
        question: "Would you rather have to live without your favourite pair of shoes or your favourite piece of clothing?",
        options: ["LOSE MY SHOES 👟", "LOSE MY CLOTHING ITEM 👕"],
        reactions: ["Those shoes have carried you through so much. 😭", "Your favourite outfit is officially entering retirement. 💀"]
    },
    {
        question: "Would you rather be able to instantly recognise a good opportunity or instantly recognise a bad decision?",
        options: ["SPOT GOOD OPPORTUNITIES 👀", "SPOT BAD DECISIONS 🚨"],
        reactions: ["You'll know when life is opening a door for you. 😎", "Your future self is grateful for that warning system. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who handles your appointments or one who handles your shopping returns?",
        options: ["APPOINTMENT MANAGER 📅", "SHOPPING RETURNS MANAGER 📦"],
        reactions: ["Your calendar is finally getting some professional help. 😎", "No more arguing with customer service over a refund. 😂"]
    },
    {
        question: "Would you rather always have the perfect thing to say to a stranger or the perfect thing to say to someone you love?",
        options: ["TALK TO STRANGERS 🤝", "TALK TO SOMEONE I LOVE ❤️"],
        reactions: ["Every introduction is about to feel effortless. 😎", "The people closest to you deserve those words. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to a luxury gym or a luxury spa?",
        options: ["LUXURY GYM 🏋️", "LUXURY SPA 💆"],
        reactions: ["Your workout routine is about to become world-class. 😎", "Rest and recovery are now part of your lifestyle. ❤️"]
    },
    {
        question: "Would you rather have to give up your favourite social event or your favourite quiet activity?",
        options: ["NO FAVOURITE SOCIAL EVENT 🎉", "NO FAVOURITE QUIET ACTIVITY 📚"],
        reactions: ["Your social calendar just lost its biggest highlight. 😭", "Your peaceful little routine is going to be missed. 🥲"]
    },
    {
        question: "Would you rather be able to instantly solve a problem at work or instantly solve a problem at home?",
        options: ["FIX WORK PROBLEMS 💼", "FIX HOME PROBLEMS 🏡"],
        reactions: ["Your colleagues are about to call you the office genius. 😂", "Your home life is getting a much-needed upgrade. 😎"]
    },
    {
        question: "Would you rather always know when to apologise or always know when to accept an apology?",
        options: ["KNOW WHEN TO APOLOGISE ❤️", "KNOW WHEN TO FORGIVE 🤝"],
        reactions: ["Taking responsibility is a strength. Respect. ❤️", "Forgiveness doesn't mean forgetting, but it can bring peace. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who makes your life more productive or more relaxing?",
        options: ["MORE PRODUCTIVE ⚡", "MORE RELAXING 🧘"],
        reactions: ["Your goals are about to get a serious head start. 😎", "You've decided that peace is also a priority. ❤️"]
    },
    {
        question: "Would you rather have to live without your favourite holiday tradition or your favourite birthday tradition?",
        options: ["LOSE HOLIDAY TRADITION 🎄", "LOSE BIRTHDAY TRADITION 🎂"],
        reactions: ["The season will never feel quite the same. 🥲", "Your birthday celebration just lost its signature moment. 😭"]
    },
    {
        question: "Would you rather always have the courage to try again or always have the wisdom to know when to stop?",
        options: ["TRY AGAIN 🔥", "KNOW WHEN TO STOP 🧠"],
        reactions: ["One more attempt could change everything. ❤️", "Sometimes walking away is the smartest victory. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free luggage or free travel accessories?",
        options: ["FREE LUGGAGE 🧳", "FREE TRAVEL ACCESSORIES 🎒"],
        reactions: ["Your suitcase collection is about to become ridiculous. 😂", "Every journey is now equipped like a professional expedition. 😎"]
    },
    {
        question: "Would you rather be able to instantly make a difficult conversation easier or instantly make an easy conversation memorable?",
        options: ["MAKE HARD TALKS EASIER ❤️", "MAKE EASY TALKS MEMORABLE ✨"],
        reactions: ["You can finally talk about difficult things without fear. 🥹", "Even small conversations become special around you. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free bottled water or free electricity at home?",
        options: ["FREE BOTTLED WATER 💧", "FREE HOME ELECTRICITY ⚡"],
        reactions: ["Hydration is now permanently sponsored. 😂", "Your electricity bill has officially been dismissed. 😎"]
    },
    {
        question: "Would you rather always know the best way to motivate yourself or the best way to motivate others?",
        options: ["MOTIVATE MYSELF 🔥", "MOTIVATE OTHERS ❤️"],
        reactions: ["Your inner drive is about to become unstoppable. 😎", "You're about to become the reason someone keeps going. 🥹"]
    },
    {
        question: "Would you rather have to give up your favourite type of music or your favourite type of food?",
        options: ["LOSE MY MUSIC 🎧", "LOSE MY FOOD 🍽️"],
        reactions: ["Your playlists will never recover from this. 😭", "Your taste buds are officially grieving. 💀"]
    },
    {
        question: "Would you rather be able to instantly find the perfect place to live or the perfect person to work with?",
        options: ["PERFECT HOME 🏡", "PERFECT WORK PARTNER 🤝"],
        reactions: ["A place where you feel at home is priceless. ❤️", "The right colleague can make every challenge easier. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who handles your finances or one who handles your career planning?",
        options: ["FINANCE ASSISTANT 💰", "CAREER ASSISTANT 💼"],
        reactions: ["Your money is about to receive some serious organisation. 😎", "Your professional future finally has a roadmap. 😂"]
    },
    {
        question: "Would you rather be able to instantly create a new habit or instantly break an old habit?",
        options: ["CREATE GOOD HABITS 🌱", "BREAK BAD HABITS 🔄"],
        reactions: ["Your daily routine is about to become a success story. 😎", "You're finally letting go of something that holds you back. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every concert venue or every sports stadium?",
        options: ["ALL CONCERT VENUES 🎤", "ALL SPORTS STADIUMS 🏟️"],
        reactions: ["Live music is about to become your second home. 😎", "The atmosphere on match day is yours forever. 😂"]
    },
    {
        question: "Would you rather always know what someone needs to hear or what someone wants to hear?",
        options: ["WHAT THEY NEED TO HEAR 🗣️", "WHAT THEY WANT TO HEAR ❤️"],
        reactions: ["Sometimes the truth is the most helpful thing. 😎", "You know how to make people feel comfortable. 🥹"]
    },
    {
        question: "Would you rather have to live without your favourite online creator or your favourite fictional character?",
        options: ["LOSE MY FAVOURITE CREATOR 📱", "LOSE MY FAVOURITE CHARACTER 🎭"],
        reactions: ["Your timeline is going to feel a little emptier. 😭", "Your fictional universe has lost its biggest star. 💀"]
    },
    {
        question: "Would you rather have a lifetime supply of free birthday cakes or free party decorations?",
        options: ["FREE BIRTHDAY CAKES 🎂", "FREE PARTY DECORATIONS 🎈"],
        reactions: ["Every celebration will have a delicious centrepiece. 😎", "Your parties are about to look professionally planned. 😂"]
    },
    {
        question: "Would you rather be able to instantly know what makes you happy or instantly know what makes you successful?",
        options: ["KNOW MY HAPPINESS ❤️", "KNOW MY SUCCESS 🏆"],
        reactions: ["Understanding yourself is a beautiful advantage. 🥹", "Clarity about success can change your whole direction. 😎"]
    },
    {
        question: "Would you rather always have a reliable internet connection or a reliable electricity supply?",
        options: ["RELIABLE INTERNET 🌐", "RELIABLE ELECTRICITY ⚡"],
        reactions: ["Your connection will never abandon you mid-task. 😎", "No more checking the power supply before making plans. 😂"]
    },
    {
        question: "Would you rather have to give up your favourite comfort show or your favourite comfort song?",
        options: ["LOSE MY COMFORT SHOW 📺", "LOSE MY COMFORT SONG 🎵"],
        reactions: ["Your familiar episodes will miss their regular visitor. 😭", "That one song will forever hold a special place. 🥲"]
    },
    {
        question: "Would you rather have a personal assistant who makes your decisions easier or one who makes your relationships better?",
        options: ["EASIER DECISIONS 🧠", "BETTER RELATIONSHIPS ❤️"],
        reactions: ["Less overthinking, more progress. That's a win. 😎", "Good relationships make everything else feel lighter. 🥹"]
    },
    {
        question: "Would you rather always have the ability to stay focused or the ability to stay creative?",
        options: ["UNBREAKABLE FOCUS 🎯", "UNLIMITED CREATIVITY 🎨"],
        reactions: ["Distractions are about to become powerless. 😎", "Your ideas are going to keep surprising everyone. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every language-learning app or every fitness app?",
        options: ["LANGUAGE APPS 🌍", "FITNESS APPS 🏋️"],
        reactions: ["Your vocabulary is about to become international. 😎", "Your fitness journey now has unlimited coaching. 😂"]
    },
    {
        question: "Would you rather be able to instantly make someone feel safe or instantly make someone feel hopeful?",
        options: ["MAKE PEOPLE FEEL SAFE 🛡️", "MAKE PEOPLE FEEL HOPEFUL 🌈"],
        reactions: ["Being someone's safe place is a beautiful gift. ❤️", "Hope can help someone keep going when things get tough. 🥹"]
    },
    {
        question: "Would you rather have to spend a year without your favourite restaurant or without your favourite café?",
        options: ["NO FAVOURITE RESTAURANT 🍽️", "NO FAVOURITE CAFÉ ☕"],
        reactions: ["Your usual order is going to miss you. 😭", "Your favourite little corner has officially closed its doors to you. 🥲"]
    },
    {
        question: "Would you rather always know the right question to ask or the right answer to give?",
        options: ["ASK THE RIGHT QUESTIONS ❓", "GIVE THE RIGHT ANSWERS 🧠"],
        reactions: ["Curiosity can open doors that answers never will. 😎", "Your wisdom is about to become everybody's favourite resource. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who takes care of your health appointments or your financial appointments?",
        options: ["HEALTH APPOINTMENTS 🩺", "FINANCIAL APPOINTMENTS 💰"],
        reactions: ["Your wellbeing is finally getting the attention it deserves. ❤️", "Your financial future is getting a proper check-up. 😎"]
    },
    {
        question: "Would you rather have to live without your favourite streaming service or your favourite music streaming service?",
        options: ["NO VIDEO STREAMING 🎬", "NO MUSIC STREAMING 🎧"],
        reactions: ["Your watchlist is about to become a collection of memories. 😭", "Your playlists are going to need a serious goodbye. 💀"]
    },
    {
        question: "Would you rather always know how to make someone laugh or how to make someone feel appreciated?",
        options: ["MAKE THEM LAUGH 😂", "MAKE THEM FEEL APPRECIATED ❤️"],
        reactions: ["Your humour is about to become someone's favourite part of the day. 😎", "A little appreciation can mean more than you realise. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free travel insurance or free health insurance?",
        options: ["FREE TRAVEL INSURANCE ✈️", "FREE HEALTH INSURANCE 🩺"],
        reactions: ["Your adventures are getting an extra layer of protection. 😎", "Peace of mind is a very valuable benefit. ❤️"]
    },
    {
        question: "Would you rather have to give up your favourite type of exercise or your favourite type of entertainment?",
        options: ["NO FAVOURITE EXERCISE 🏃", "NO FAVOURITE ENTERTAINMENT 🎬"],
        reactions: ["Your workout routine is about to lose its favourite part. 😭", "Your relaxation time is going to need a new hobby. 😂"]
    },
    {
        question: "Would you rather always have the courage to ask for what you deserve or the wisdom to recognise when you deserve more?",
        options: ["ASK FOR WHAT I DESERVE 🗣️", "RECOGNISE MY WORTH ❤️"],
        reactions: ["Your voice is finally getting the space it deserves. 😎", "Knowing your worth is the beginning of better choices. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who handles your home maintenance or your vehicle maintenance?",
        options: ["HOME MAINTENANCE 🏡", "VEHICLE MAINTENANCE 🚗"],
        reactions: ["No more discovering leaks at the worst possible time. 😂", "Your car is about to receive better care than most people. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every public library or every public park?",
        options: ["ALL LIBRARIES 📚", "ALL PARKS 🌳"],
        reactions: ["Knowledge is now available wherever you go. 😎", "Fresh air and peaceful walks are officially unlimited. ❤️"]
    },
    {
        question: "Would you rather be able to instantly find a solution to a personal problem or a solution to a global problem?",
        options: ["SOLVE MY OWN PROBLEM 🧠", "SOLVE A GLOBAL PROBLEM 🌍"],
        reactions: ["Sometimes fixing your own world is the first step. ❤️", "Imagine making life better for millions of people. 🥹"]
    },
    {
        question: "Would you rather always know when to be patient or when to take action?",
        options: ["KNOW WHEN TO WAIT ⏳", "KNOW WHEN TO ACT ⚡"],
        reactions: ["Good things sometimes need the right timing. ❤️", "Some opportunities need you to move immediately. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free phone accessories or free computer accessories?",
        options: ["PHONE ACCESSORIES 📱", "COMPUTER ACCESSORIES 💻"],
        reactions: ["Your phone setup is about to become unstoppable. 😂", "Your workstation is getting the ultimate upgrade. 😎"]
    },
    {
        question: "Would you rather be able to instantly make a boring day exciting or an exciting day unforgettable?",
        options: ["MAKE BORING DAYS EXCITING 🎉", "MAKE EXCITING DAYS UNFORGETTABLE ✨"],
        reactions: ["Even a random Tuesday is about to become an adventure. 😂", "Every great moment now comes with a lifetime memory. ❤️"]
    },
    {
        question: "Would you rather have to live without your favourite type of weather or your favourite type of scenery?",
        options: ["LOSE MY FAVOURITE WEATHER 🌦️", "LOSE MY FAVOURITE SCENERY 🌄"],
        reactions: ["Your perfect weather day is officially cancelled. 😭", "That beautiful view will live on in your memories. 🥲"]
    },
    {
        question: "Would you rather always have someone who believes in your dreams or someone who challenges you to achieve them?",
        options: ["BELIEVES IN MY DREAMS ❤️", "CHALLENGES ME TO ACHIEVE THEM 🔥"],
        reactions: ["Having someone in your corner means everything. 🥹", "A little push can take you further than comfort ever will. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free electricity or free internet for your entire neighbourhood?",
        options: ["FREE ELECTRICITY ⚡", "FREE INTERNET 🌐"],
        reactions: ["Your entire home can finally function without power worries. 😎", "You've just become the neighbourhood's favourite person. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who plans your meals or one who plans your workouts?",
        options: ["MEAL PLANNER 🍲", "WORKOUT PLANNER 🏋️"],
        reactions: ["Your food routine is about to become effortless. 😎", "Your fitness goals now have a proper strategy. 😂"]
    },
    {
        question: "Would you rather be able to instantly find the right words during a breakup or during a job resignation?",
        options: ["BREAKUP WORDS 💔", "RESIGNATION WORDS 💼"],
        reactions: ["Some conversations are hard, but honesty matters. ❤️", "Your resignation letter is about to be professionally legendary. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online game or every educational platform?",
        options: ["ALL ONLINE GAMES 🎮", "ALL EDUCATIONAL PLATFORMS 🎓"],
        reactions: ["Your gaming library is about to become endless. 😎", "Your curiosity has just received an unlimited budget. 😂"]
    },
    {
        question: "Would you rather always have the ability to make a good first move or make a good final decision?",
        options: ["MAKE THE FIRST MOVE 🚀", "MAKE THE FINAL DECISION 🎯"],
        reactions: ["You don't wait around for life to happen. 😎", "Your choices are about to have some serious weight. 😂"]
    },
    {
        question: "Would you rather have to give up your favourite indoor activity or your favourite outdoor activity?",
        options: ["NO FAVOURITE INDOOR ACTIVITY 🏠", "NO FAVOURITE OUTDOOR ACTIVITY 🌳"],
        reactions: ["Your cosy little routine is going to be missed. 🥲", "Your outdoor adventures are officially on pause. 😭"]
    },
    {
        question: "Would you rather have a personal assistant who always finds a way to save money or one who always finds a way to save time?",
        options: ["SAVE MONEY 💰", "SAVE TIME ⏳"],
        reactions: ["Your budget is about to become very proud of you. 😎", "Time is priceless. You've made a strong choice. 😂"]
    },
    {
        question: "Would you rather always know how to comfort someone or how to encourage someone?",
        options: ["COMFORT PEOPLE ❤️", "ENCOURAGE PEOPLE 🔥"],
        reactions: ["Your presence makes difficult days a little easier. 🥹", "You're the voice that reminds people they can do it. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every airport lounge or every hotel lounge?",
        options: ["AIRPORT LOUNGES ✈️", "HOTEL LOUNGES 🏨"],
        reactions: ["Waiting for flights has never looked this luxurious. 😎", "Your hotel stays are about to become even more comfortable. 😂"]
    },
    {
        question: "Would you rather be able to instantly find a great mentor or instantly become a great mentor?",
        options: ["FIND A GREAT MENTOR 🧑‍🏫", "BECOME A GREAT MENTOR ❤️"],
        reactions: ["The right guidance can change everything. 🥹", "Someone else's journey is about to benefit from your experience. ❤️"]
    },
    {
        question: "Would you rather always have the perfect amount of money or the perfect amount of free time?",
        options: ["PERFECT MONEY 💰", "PERFECT FREE TIME ⏳"],
        reactions: ["Financial stress has officially left the building. 😎", "You finally have time to enjoy the life you're building. ❤️"]
    },
    {
        question: "Would you rather have to live without your favourite type of dessert or your favourite type of snack?",
        options: ["NO FAVOURITE DESSERT 🍰", "NO FAVOURITE SNACK 🍿"],
        reactions: ["Your sweet moments are about to become memories. 😭", "Your movie nights have lost their best companion. 😂"]
    },
    {
        question: "Would you rather be able to instantly solve a conflict or instantly prevent a conflict?",
        options: ["SOLVE CONFLICTS 🤝", "PREVENT CONFLICTS 🛡️"],
        reactions: ["Your mediation skills are officially world-class. 😎", "Peace before problems. That's a powerful ability. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fuel or free car maintenance?",
        options: ["FREE FUEL ⛽", "FREE CAR MAINTENANCE 🔧"],
        reactions: ["Fuel prices can no longer ruin your plans. 😎", "Unexpected repair bills are officially cancelled. 😂"]
    },
    {
        question: "Would you rather always have the confidence to start a conversation or the confidence to end one?",
        options: ["START CONVERSATIONS 🤝", "END CONVERSATIONS 🚶"],
        reactions: ["No more standing around wondering what to say. 😂", "You've mastered the graceful exit. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who makes every journey comfortable or every workday productive?",
        options: ["COMFORTABLE JOURNEYS ✈️", "PRODUCTIVE WORKDAYS 💼"],
        reactions: ["Even travelling is now a luxury experience. 😎", "Your workday is about to run like a well-oiled machine. 😂"]
    },
    {
        question: "Would you rather be able to instantly understand any technical manual or any legal document?",
        options: ["TECHNICAL MANUALS 🛠️", "LEGAL DOCUMENTS ⚖️"],
        reactions: ["No more staring at instructions like they're written in alien language. 😂", "You'll finally understand all that complicated fine print. 😎"]
    },
    {
        question: "Would you rather always have a good reason to smile or always have a good reason to be proud of yourself?",
        options: ["REASONS TO SMILE 😊", "REASONS TO BE PROUD 🏆"],
        reactions: ["Happiness is a beautiful thing to carry around. ❤️", "You've earned the right to recognise your own progress. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh flowers or free indoor plants?",
        options: ["FRESH FLOWERS 💐", "INDOOR PLANTS 🪴"],
        reactions: ["Your home will always have a little colour and beauty. ❤️", "Your living space is about to become a green paradise. 😎"]
    },
    {
        question: "Would you rather be able to instantly make a difficult choice easier or make a difficult task easier?",
        options: ["EASIER CHOICES 🧠", "EASIER TASKS ⚡"],
        reactions: ["Decision fatigue has officially been defeated. 😎", "Your to-do list is about to become much less intimidating. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who handles your online accounts or your household subscriptions?",
        options: ["ONLINE ACCOUNTS 🔐", "HOUSEHOLD SUBSCRIPTIONS 🧾"],
        reactions: ["Passwords and logins are finally under control. 😎", "No more paying for services you forgot you subscribed to. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel welcome or how to make someone feel respected?",
        options: ["MAKE THEM FEEL WELCOME 🤗", "MAKE THEM FEEL RESPECTED 🤝"],
        reactions: ["People feel at home around you. That's a gift. ❤️", "Respect is something people will never forget. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every museum in the world or every national park in the world?",
        options: ["ALL MUSEUMS 🏛️", "ALL NATIONAL PARKS 🌳"],
        reactions: ["History and culture are now your playground. 😎", "Nature has officially become your favourite destination. ❤️"]
    },
    {
        question: "Would you rather be able to instantly find a solution to a career problem or a financial problem?",
        options: ["CAREER SOLUTION 💼", "FINANCIAL SOLUTION 💰"],
        reactions: ["Your next professional move is about to become clearer. 😎", "Your money worries are getting a serious reality check. 😂"]
    },
    {
        question: "Would you rather always have the ability to learn quickly or the ability to remember everything?",
        options: ["LEARN QUICKLY ⚡", "REMEMBER EVERYTHING 🧠"],
        reactions: ["New skills are about to become your favourite hobby. 😎", "Your brain is now a searchable database. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free cinema tickets or free theatre tickets?",
        options: ["FREE CINEMA 🎬", "FREE THEATRE 🎭"],
        reactions: ["Every blockbuster is officially on your watchlist. 😎", "Live performances are about to become your weekend routine. ❤️"]
    },
    {
        question: "Would you rather be able to instantly know when someone needs advice or when someone just needs someone to listen?",
        options: ["KNOW WHEN TO ADVISE 🧠", "KNOW WHEN TO LISTEN 👂"],
        reactions: ["Your guidance could help someone avoid a difficult mistake. ❤️", "Sometimes the best thing you can offer is your attention. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who plans your weekends or your weekday evenings?",
        options: ["WEEKEND PLANNER 🎉", "WEEKDAY EVENING PLANNER 🌙"],
        reactions: ["Your weekends are about to become legendary. 😂", "Even after work, your life has a proper plan. 😎"]
    },
    {
        question: "Would you rather have to live without your favourite kind of footwear or your favourite kind of clothing?",
        options: ["LOSE MY FAVOURITE FOOTWEAR 👟", "LOSE MY FAVOURITE CLOTHING 👕"],
        reactions: ["Your feet are about to enter a difficult chapter. 😭", "Your signature outfit is officially retired. 💀"]
    },
    {
        question: "Would you rather always know how to turn a failure into a lesson or a setback into an opportunity?",
        options: ["TURN FAILURE INTO A LESSON 📚", "TURN SETBACKS INTO OPPORTUNITIES 🚀"],
        reactions: ["Every mistake is now teaching you something useful. ❤️", "You're finding doors where other people see walls. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every professional networking event or every career workshop?",
        options: ["NETWORKING EVENTS 🤝", "CAREER WORKSHOPS 🎓"],
        reactions: ["Your contact list is about to become very interesting. 😎", "Your skills and career prospects are getting a serious upgrade. 😂"]
    },
    {
        question: "Would you rather always have a good reason to keep going or a good reason to start something new?",
        options: ["KEEP GOING 🔥", "START SOMETHING NEW 🌱"],
        reactions: ["Your resilience is stronger than the difficult season. ❤️", "Fresh beginnings can lead to incredible things. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free home-cooked meals or free restaurant meals?",
        options: ["FREE HOME-COOKED MEALS 🍲", "FREE RESTAURANT MEALS 🍽️"],
        reactions: ["Comfort food made with love, every single day. ❤️", "Your favourite restaurants are now permanently on your budget. 😂"]
    },
    {
        question: "Would you rather always know when to trust your instincts or when to ask for advice?",
        options: ["TRUST MY INSTINCTS 🧭", "ASK FOR ADVICE 🤝"],
        reactions: ["Your inner voice is about to become your best guide. 😎", "Wisdom sometimes comes from listening to someone else's experience. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online productivity tool or every creative design tool?",
        options: ["PRODUCTIVITY TOOLS ⚡", "CREATIVE DESIGN TOOLS 🎨"],
        reactions: ["Your workflow is about to become ridiculously efficient. 😎", "Your creative ideas finally have all the tools they need. 😂"]
    },
    {
        question: "Would you rather always know the best way to encourage a child or the best way to teach a child?",
        options: ["ENCOURAGE CHILDREN ❤️", "TEACH CHILDREN 📚"],
        reactions: ["A few kind words can build a lifetime of confidence. 🥹", "You're helping shape the next generation. That's powerful. ❤️"]
    },
    {
        question: "Would you rather have to spend a year without your favourite messaging app or your favourite social network?",
        options: ["NO MESSAGING APP 💬", "NO SOCIAL NETWORK 📱"],
        reactions: ["Your conversations are about to find a new home. 😭", "Your timeline will have to learn how to live without you. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who manages your goals or one who manages your habits?",
        options: ["GOAL MANAGER 🎯", "HABIT MANAGER 🔄"],
        reactions: ["Your big ambitions are finally getting a clear roadmap. 😎", "Small daily improvements are about to become unstoppable. ❤️"]
    },
    {
        question: "Would you rather always have a good idea or always have the courage to execute an idea?",
        options: ["ENDLESS GOOD IDEAS 💡", "COURAGE TO EXECUTE 🚀"],
        reactions: ["Your notebook is about to become a treasure chest. 😂", "Ideas are great, but action changes everything. 🔥"]
    },
    {
        question: "Would you rather have a lifetime supply of free home appliances or free furniture?",
        options: ["FREE HOME APPLIANCES 🧺", "FREE FURNITURE 🛋️"],
        reactions: ["Your home is about to become a showroom. 😎", "Every room is getting a serious makeover. 😂"]
    },
    {
        question: "Would you rather always know when someone is being kind or when someone is being genuine?",
        options: ["SPOT KINDNESS ❤️", "SPOT GENUINENESS 👀"],
        reactions: ["You'll notice the little things people do for others. 🥹", "Authenticity is rare. Being able to recognise it is powerful. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every cooking class or every dance class?",
        options: ["COOKING CLASSES 🍳", "DANCE CLASSES 💃"],
        reactions: ["Your kitchen skills are about to become professional. 😎", "Your dance moves are about to surprise everybody. 😂"]
    },
    {
        question: "Would you rather always have a solution to a difficult conversation or a difficult situation?",
        options: ["SOLVE THE CONVERSATION 🗣️", "SOLVE THE SITUATION 🧩"],
        reactions: ["Words can make the hardest moments easier. ❤️", "You're becoming the person who finds a way forward. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free mobile phones or free laptops?",
        options: ["FREE PHONES 📱", "FREE LAPTOPS 💻"],
        reactions: ["Your phone collection is about to become a technology museum. 😂", "Your workstation will never experience an upgrade shortage. 😎"]
    },
    {
        question: "Would you rather be able to instantly understand what motivates you or what distracts you?",
        options: ["UNDERSTAND MY MOTIVATION 🔥", "UNDERSTAND MY DISTRACTIONS 👀"],
        reactions: ["Knowing what drives you can change how you work. ❤️", "You've finally discovered who's stealing your focus. 😂"]
    },
    {
        question: "Would you rather always have a perfect balance between work and life or perfect balance between spending and saving?",
        options: ["WORK-LIFE BALANCE ⚖️", "SPENDING-SAVING BALANCE 💰"],
        reactions: ["Your career and personal life are finally getting along. 😎", "Your finances are about to become much healthier. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every public swimming pool or every public sports facility?",
        options: ["ALL SWIMMING POOLS 🏊", "ALL SPORTS FACILITIES 🏟️"],
        reactions: ["Your summer plans are sorted for life. 😎", "Every sport you love now has a place to play. 😂"]
    },
    {
        question: "Would you rather always know the right time to celebrate or the right time to reflect?",
        options: ["KNOW WHEN TO CELEBRATE 🎉", "KNOW WHEN TO REFLECT 🧠"],
        reactions: ["Life is too short not to celebrate the little wins. ❤️", "A little reflection can make the next step clearer. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your subscriptions or your utility bills?",
        options: ["SUBSCRIPTION MANAGER 📱", "UTILITY BILL MANAGER 🧾"],
        reactions: ["No more paying for three streaming services you never use. 😂", "Your monthly bills are finally under control. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh vegetables or free fresh fish?",
        options: ["FREE VEGETABLES 🥦", "FREE FRESH FISH 🐟"],
        reactions: ["Your meals are about to become a nutritionist's dream. 😎", "Your seafood cravings have secured lifetime funding. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel better or how to make someone feel stronger?",
        options: ["HELP THEM FEEL BETTER ❤️", "HELP THEM FEEL STRONGER 💪"],
        reactions: ["Your kindness can make a difficult day lighter. 🥹", "You're reminding people of the strength they already have. 🔥"]
    },
    {
        question: "Would you rather have to live without your favourite kind of transport or your favourite travel destination?",
        options: ["LOSE MY TRANSPORT 🚗", "LOSE MY DESTINATION 🏝️"],
        reactions: ["Getting around will never feel quite the same. 😭", "Your dream holiday spot is now a beautiful memory. 🥲"]
    },
    {
        question: "Would you rather be able to instantly find the perfect solution or instantly find the perfect person to help?",
        options: ["FIND THE SOLUTION 🧩", "FIND THE RIGHT PERSON 🤝"],
        reactions: ["You can finally move forward without endless guessing. 😎", "Sometimes the right connection is the solution. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free home cleaning or free laundry services?",
        options: ["FREE HOUSE CLEANING 🧹", "FREE LAUNDRY 🧺"],
        reactions: ["Your home will always be guest-ready. 😎", "Laundry day has officially been cancelled forever. 😂"]
    },
    {
        question: "Would you rather always have the patience to listen or the confidence to speak?",
        options: ["PATIENCE TO LISTEN 👂", "CONFIDENCE TO SPEAK 🗣️"],
        reactions: ["Listening is an underrated superpower. ❤️", "Your voice deserves to be heard. 🔥"]
    },
    {
        question: "Would you rather have unlimited free access to every art gallery or every music festival?",
        options: ["ALL ART GALLERIES 🎨", "ALL MUSIC FESTIVALS 🎶"],
        reactions: ["Your weekends are about to become a cultural adventure. 😎", "Live music, great energy and unforgettable memories. ❤️"]
    },
    {
        question: "Would you rather be able to instantly recognise a genuine opportunity or instantly recognise a genuine relationship?",
        options: ["SPOT OPPORTUNITIES 👀", "SPOT REAL CONNECTIONS ❤️"],
        reactions: ["You won't let a golden opportunity pass you by. 😎", "You'll know which connections are worth protecting. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who handles your difficult tasks or one who handles your repetitive tasks?",
        options: ["DIFFICULT TASKS 🧠", "REPETITIVE TASKS 🔄"],
        reactions: ["The things you've been avoiding are finally getting done. 😎", "Goodbye to doing the same boring thing every single day. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free cinema popcorn or free cinema drinks?",
        options: ["FREE POPCORN 🍿", "FREE DRINKS 🥤"],
        reactions: ["The movie is secondary. The popcorn is the main event. 😂", "Your cinema seat now comes with unlimited refreshment. 😎"]
    },
    {
        question: "Would you rather always know how to make a good impression on a new team or how to earn the trust of an old team?",
        options: ["IMPRESS A NEW TEAM ✨", "EARN AN OLD TEAM'S TRUST 🤝"],
        reactions: ["Your first day is about to be unforgettable. 😎", "Trust takes time, but it makes great teams. ❤️"]
    },
    {
        question: "Would you rather be able to instantly find a solution to a technical problem or a communication problem?",
        options: ["TECHNICAL SOLUTIONS 💻", "COMMUNICATION SOLUTIONS 🗣️"],
        reactions: ["Every glitch is about to surrender to you. 😂", "Misunderstandings are about to become a thing of the past. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online book or every online documentary?",
        options: ["ALL ONLINE BOOKS 📚", "ALL DOCUMENTARIES 🎥"],
        reactions: ["Your reading list is about to become infinite. 😎", "Your curiosity has officially taken over your watchlist. 😂"]
    },
    {
        question: "Would you rather always have the ability to forgive or the ability to forget?",
        options: ["ALWAYS FORGIVE ❤️", "ALWAYS FORGET 🧠"],
        reactions: ["Forgiveness can free you from carrying old pain. 🥹", "Your mind is about to become a very peaceful place. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who plans your daily meals or your daily outfits?",
        options: ["MEAL PLANNER 🍽️", "OUTFIT PLANNER 👗"],
        reactions: ["No more standing in the kitchen wondering what to eat. 😂", "No more wardrobe debates before leaving the house. 😎"]
    },
    {
        question: "Would you rather have to live without your favourite childhood memory or your favourite childhood toy?",
        options: ["LOSE A CHILDHOOD MEMORY 🥹", "LOSE A CHILDHOOD TOY 🧸"],
        reactions: ["Some memories are too precious to lose. ❤️", "That toy deserves a proper farewell ceremony. 😭"]
    },
    {
        question: "Would you rather always know the best way to spend your money or the best way to invest your money?",
        options: ["SPEND WISELY 💳", "INVEST WISELY 📈"],
        reactions: ["Your purchases are about to become much more intentional. 😎", "Your money is finally getting a chance to grow. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free haircuts or free manicures?",
        options: ["FREE HAIRCUTS 💈", "FREE MANICURES 💅"],
        reactions: ["Your barber will never see an empty appointment book again. 😂", "Your nails are about to look professionally maintained forever. 😎"]
    },
    {
        question: "Would you rather always have the ability to stay optimistic or the ability to stay realistic?",
        options: ["STAY OPTIMISTIC ☀️", "STAY REALISTIC 🧠"],
        reactions: ["You always find a reason to believe things can improve. ❤️", "You see things clearly without getting carried away. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your professional network or your personal relationships?",
        options: ["PROFESSIONAL NETWORK 🤝", "PERSONAL RELATIONSHIPS ❤️"],
        reactions: ["Your career connections are about to become stronger. 😎", "The people who matter most are getting your attention. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online design template or every online stock photo?",
        options: ["ALL DESIGN TEMPLATES 🎨", "ALL STOCK PHOTOS 📸"],
        reactions: ["Your next presentation is about to look professionally designed. 😎", "Your creative projects will never run out of visuals. 😂"]
    },
    {
        question: "Would you rather always know when to make a fresh start or when to stay committed?",
        options: ["KNOW WHEN TO START OVER 🌱", "KNOW WHEN TO STAY COMMITTED 🔒"],
        reactions: ["Sometimes a new chapter is exactly what you need. ❤️", "Consistency can turn an ordinary effort into something great. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh coffee beans or free tea leaves?",
        options: ["FREE COFFEE BEANS ☕", "FREE TEA LEAVES 🍵"],
        reactions: ["Your mornings are about to smell incredible. 😎", "Your tea routine is officially sorted for life. ❤️"]
    },
    {
        question: "Would you rather be able to instantly find the perfect words for an apology or the perfect words for a thank-you?",
        options: ["PERFECT APOLOGY ❤️", "PERFECT THANK-YOU 🙏"],
        reactions: ["Taking responsibility is never a weakness. 🥹", "Gratitude deserves more than a quick 'thanks'. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who keeps your home organised or your digital files organised?",
        options: ["ORGANISED HOME 🏡", "ORGANISED DIGITAL FILES 💻"],
        reactions: ["Your living space is finally getting some peace. 😎", "Your downloads folder is about to become a work of art. 😂"]
    },
    {
        question: "Would you rather always have the ability to learn from criticism or the ability to ignore unnecessary criticism?",
        options: ["LEARN FROM CRITICISM 🧠", "IGNORE UNNECESSARY CRITICISM 🛡️"],
        reactions: ["Growth starts when you can hear feedback without losing confidence. ❤️", "Not every opinion deserves a seat at your table. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every cooking ingredient or every kitchen appliance?",
        options: ["FREE INGREDIENTS 🥕", "FREE KITCHEN APPLIANCES 🍳"],
        reactions: ["Your pantry is about to become a chef's paradise. 😂", "Your kitchen is getting a serious technological upgrade. 😎"]
    },
    {
        question: "Would you rather be able to instantly make any room feel welcoming or any event feel exciting?",
        options: ["WELCOME EVERY ROOM 🤗", "EXCITE EVERY EVENT 🎉"],
        reactions: ["People will feel comfortable the moment they walk in. ❤️", "Every gathering is about to become the event of the year. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free public transport or free ride-hailing services?",
        options: ["FREE PUBLIC TRANSPORT 🚌", "FREE RIDE-HAILING 🚕"],
        reactions: ["Your commute is officially sorted. 😎", "Door-to-door convenience without checking the fare. 😂"]
    },
    {
        question: "Would you rather always know the best way to manage a team or the best way to motivate a team?",
        options: ["MANAGE A TEAM 👑", "MOTIVATE A TEAM 🔥"],
        reactions: ["Your leadership skills are about to become seriously impressive. 😎", "Your team will remember how you made them feel. ❤️"]
    },
    {
        question: "Would you rather have to live without your favourite online shopping store or your favourite food delivery service?",
        options: ["LOSE MY SHOPPING STORE 🛍️", "LOSE MY FOOD DELIVERY 🍔"],
        reactions: ["Your saved shopping list is officially unemployed. 😭", "The kitchen is calling. You can no longer ignore it. 😂"]
    },
    {
        question: "Would you rather be able to instantly understand a person's intentions or instantly understand their emotions?",
        options: ["UNDERSTAND INTENTIONS 👀", "UNDERSTAND EMOTIONS ❤️"],
        reactions: ["You can finally tell what people are really after. 😎", "You'll know how to respond with more empathy. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who finds you the best deals or negotiates the best deals for you?",
        options: ["FIND THE BEST DEALS 🔍", "NEGOTIATE THE BEST DEALS 🤝"],
        reactions: ["Your shopping habits are about to become extremely strategic. 😂", "Your bargaining skills now have professional backup. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online fitness programme or every online cooking programme?",
        options: ["ALL FITNESS PROGRAMMES 🏋️", "ALL COOKING PROGRAMMES 🍳"],
        reactions: ["Your workout routine is about to have endless variety. 😎", "Your kitchen skills are getting a serious upgrade. 😂"]
    },
    {
        question: "Would you rather always have the patience to build something great or the courage to change something broken?",
        options: ["PATIENCE TO BUILD 🏗️", "COURAGE TO CHANGE 🔥"],
        reactions: ["Great things take time, and you're ready for the process. ❤️", "Change can be uncomfortable, but sometimes it's necessary. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh eggs or free fresh milk?",
        options: ["FREE EGGS 🥚", "FREE MILK 🥛"],
        reactions: ["Breakfast is officially sorted for life. 😂", "Your cereal and smoothies will never run dry. 😎"]
    },
    {
        question: "Would you rather always know how to make a good presentation or how to tell a great story?",
        options: ["GREAT PRESENTATIONS 📊", "GREAT STORYTELLING 📖"],
        reactions: ["Your slides are about to become the highlight of every meeting. 😎", "People will actually listen when you start talking. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who handles your event invitations or your event follow-ups?",
        options: ["INVITATION MANAGER 💌", "FOLLOW-UP MANAGER 📞"],
        reactions: ["Your guest list is about to become perfectly organised. 😂", "Nobody is getting forgotten after the event. 😎"]
    },
    {
        question: "Would you rather always know the right way to encourage a friend or the right way to challenge a friend?",
        options: ["ENCOURAGE MY FRIEND ❤️", "CHALLENGE MY FRIEND 🔥"],
        reactions: ["Your words could be exactly what they need today. 🥹", "Real friendship sometimes means telling the truth. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online language course or every online business course?",
        options: ["LANGUAGE COURSES 🌍", "BUSINESS COURSES 📈"],
        reactions: ["Your next conversation could happen in a completely new language. 😎", "Your business ideas are about to get some serious structure. 😂"]
    },
    {
        question: "Would you rather be able to instantly find a way to make money or a way to save money?",
        options: ["FIND WAYS TO EARN 💰", "FIND WAYS TO SAVE 🏦"],
        reactions: ["Your next income stream is waiting to be discovered. 😎", "Your money will finally stop disappearing mysteriously. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free notebooks or free digital storage?",
        options: ["FREE NOTEBOOKS 📓", "FREE DIGITAL STORAGE 💾"],
        reactions: ["Every idea gets a place to live. 😎", "You'll never see the dreaded storage-full notification again. 😂"]
    },
    {
        question: "Would you rather always know when someone needs a compliment or when someone needs honest feedback?",
        options: ["GIVE THE COMPLIMENT ❤️", "GIVE HONEST FEEDBACK 🗣️"],
        reactions: ["A genuine compliment can change someone's entire day. 🥹", "Honest feedback can help someone become better. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every public beach or every public garden?",
        options: ["ALL PUBLIC BEACHES 🏖️", "ALL PUBLIC GARDENS 🌺"],
        reactions: ["The sound of waves is about to become your therapy. ❤️", "Peaceful walks and beautiful scenery whenever you want. 😎"]
    },
    {
        question: "Would you rather be able to instantly solve any misunderstanding or instantly prevent any misunderstanding?",
        options: ["FIX MISUNDERSTANDINGS 🤝", "PREVENT MISUNDERSTANDINGS 🛡️"],
        reactions: ["No more arguments over things nobody actually meant. 😂", "Communication is about to become your strongest skill. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who handles your daily errands or your weekly planning?",
        options: ["DAILY ERRANDS 🛒", "WEEKLY PLANNING 📅"],
        reactions: ["Your small responsibilities are finally someone else's problem. 😎", "Your entire week is about to run smoothly. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online photography course or every online writing course?",
        options: ["PHOTOGRAPHY COURSES 📸", "WRITING COURSES ✍️"],
        reactions: ["Your camera skills are about to become professional. 😎", "Your words are about to become your strongest tool. ❤️"]
    },
    {
        question: "Would you rather always have the confidence to try something difficult or the patience to practise until you're great at it?",
        options: ["COURAGE TO TRY 💪", "PATIENCE TO PRACTISE 🎯"],
        reactions: ["You don't need to be ready to take the first step. ❤️", "Mastery is built one practice session at a time. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free phone chargers or free power banks?",
        options: ["FREE CHARGERS 🔌", "FREE POWER BANKS 🔋"],
        reactions: ["Every room in your house will have a charger. 😂", "Your phone battery is never going to catch you unprepared. 😎"]
    },
    {
        question: "Would you rather always know how to make a good decision for yourself or a good decision for someone else?",
        options: ["DECIDE FOR MYSELF 🧭", "HELP OTHERS DECIDE 🤝"],
        reactions: ["Trusting your own judgement is a powerful skill. ❤️", "Your advice could help someone avoid a costly mistake. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online movie or every online music album?",
        options: ["ALL ONLINE MOVIES 🎬", "ALL MUSIC ALBUMS 🎵"],
        reactions: ["Your watchlist is now longer than your free time. 😂", "Your music library is officially endless. 😎"]
    },
    {
        question: "Would you rather always have the ability to stay positive during difficult times or the ability to stay focused during distractions?",
        options: ["STAY POSITIVE ☀️", "STAY FOCUSED 🎯"],
        reactions: ["Your hope is stronger than the situation. ❤️", "Nothing is pulling your attention away from the goal. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your appointments or your travel documents?",
        options: ["APPOINTMENTS 📅", "TRAVEL DOCUMENTS 🛂"],
        reactions: ["Your calendar will never catch you off guard again. 😂", "No more last-minute passport panic. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh fruit juice or free smoothies?",
        options: ["FREE FRUIT JUICE 🍊", "FREE SMOOTHIES 🥤"],
        reactions: ["Your breakfast is about to become very refreshing. 😎", "Your blender is officially working overtime. 😂"]
    },
    {
        question: "Would you rather always know when to take a break from someone or when to make more effort with someone?",
        options: ["KNOW WHEN TO STEP BACK 🕊️", "KNOW WHEN TO TRY HARDER ❤️"],
        reactions: ["Boundaries are healthy. Protect your peace. ❤️", "Some relationships deserve a little more effort. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online career platform or every online networking platform?",
        options: ["CAREER PLATFORMS 💼", "NETWORKING PLATFORMS 🤝"],
        reactions: ["Your professional opportunities are about to expand. 😎", "The right connection could change your entire journey. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free cooking oil or free spices?",
        options: ["FREE COOKING OIL 🫒", "FREE SPICES 🌶️"],
        reactions: ["Your kitchen essentials are officially covered. 😂", "Your meals are about to have unlimited flavour. 😎"]
    },
    {
        question: "Would you rather always know how to make someone feel included or how to make someone feel important?",
        options: ["MAKE THEM FEEL INCLUDED 🤗", "MAKE THEM FEEL IMPORTANT ❤️"],
        reactions: ["Nobody gets left out when you're around. 🥹", "You know how to make people feel seen and valued. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who manages your household budget or your personal savings goals?",
        options: ["HOUSEHOLD BUDGET 🧾", "PERSONAL SAVINGS 🏦"],
        reactions: ["Your monthly spending is finally getting organised. 😎", "Your future plans are about to get some financial structure. 😂"]
    },
    {
        question: "Would you rather be able to instantly find a solution to a relationship problem or a career problem?",
        options: ["RELATIONSHIP SOLUTION ❤️", "CAREER SOLUTION 💼"],
        reactions: ["Healthy connections deserve the effort. 🥹", "Your professional journey is about to become clearer. 😎"]
    },
    {
        question: "Would you rather always have the courage to speak your truth or the wisdom to know when not to speak?",
        options: ["SPEAK MY TRUTH 🗣️", "KNOW WHEN TO BE SILENT 🤐"],
        reactions: ["Your voice is worth using. Say what matters. ❤️", "Silence can be powerful when it comes from wisdom. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh coffee or free hot chocolate?",
        options: ["FREE COFFEE ☕", "FREE HOT CHOCOLATE 🍫"],
        reactions: ["Your mornings have officially been upgraded. 😎", "Comfort in a cup, every single day. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online finance course or every online technology course?",
        options: ["FINANCE COURSES 💰", "TECHNOLOGY COURSES 💻"],
        reactions: ["Your money knowledge is about to become seriously impressive. 😎", "Your technical skills are getting a lifetime upgrade. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult day easier or a good day even better?",
        options: ["MAKE BAD DAYS EASIER ❤️", "MAKE GOOD DAYS BETTER ☀️"],
        reactions: ["Sometimes getting through the day is already a victory. 🥹", "You're making the good moments even more memorable. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your digital security or your physical security?",
        options: ["DIGITAL SECURITY 🔐", "PHYSICAL SECURITY 🛡️"],
        reactions: ["Your passwords and accounts are finally getting proper protection. 😎", "Your safety is now somebody's full-time responsibility. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every public library or every online learning platform?",
        options: ["PUBLIC LIBRARIES 📚", "ONLINE LEARNING 🎓"],
        reactions: ["Quiet reading spaces and endless books. Perfect. ❤️", "Your next skill is just one lesson away. 😎"]
    },
    {
        question: "Would you rather always have the ability to make someone feel hopeful or make someone feel understood?",
        options: ["GIVE PEOPLE HOPE 🌈", "MAKE PEOPLE FEEL UNDERSTOOD ❤️"],
        reactions: ["Your words can help someone see a way forward. 🥹", "Being understood can make a heavy day feel lighter. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free travel bags or free travel pillows?",
        options: ["FREE TRAVEL BAGS 🧳", "FREE TRAVEL PILLOWS 😴"],
        reactions: ["Every journey will have the perfect luggage. 😎", "Long trips are about to become surprisingly comfortable. 😂"]
    },
    {
        question: "Would you rather always know when to be ambitious or when to be content?",
        options: ["KNOW WHEN TO AIM HIGH 🚀", "KNOW WHEN TO BE CONTENT ❤️"],
        reactions: ["Your dreams are getting the energy they deserve. 🔥", "Appreciating what you have is a powerful kind of wealth. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who helps you build better habits or break bad routines?",
        options: ["BUILD BETTER HABITS 🌱", "BREAK BAD ROUTINES 🔄"],
        reactions: ["Small improvements are about to transform your days. 😎", "Your old habits are officially on notice. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online news platform or every online entertainment platform?",
        options: ["ALL NEWS PLATFORMS 📰", "ALL ENTERTAINMENT PLATFORMS 🎬"],
        reactions: ["You'll always know what's happening around the world. 😎", "Your downtime is about to become unlimited. 😂"]
    },
    {
        question: "Would you rather always know the right way to respond to rejection or the right way to respond to criticism?",
        options: ["HANDLE REJECTION ❤️", "HANDLE CRITICISM 🧠"],
        reactions: ["One person's no doesn't define your value. Keep moving. ❤️", "Feedback doesn't have to break your confidence. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh vegetables or free cooking spices?",
        options: ["FREE VEGETABLES 🥦", "FREE SPICES 🌶️"],
        reactions: ["Your meals are about to become colourful and nutritious. 😎", "Every dish will have the flavour it deserves. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who plans your career development or your personal development?",
        options: ["CAREER DEVELOPMENT 💼", "PERSONAL DEVELOPMENT 🌱"],
        reactions: ["Your professional growth finally has a clear direction. 😎", "Becoming a better version of yourself is always worth it. ❤️"]
    },
    {
        question: "Would you rather always know how to make a good first impression or how to leave a lasting impression?",
        options: ["GREAT FIRST IMPRESSION ✨", "LASTING IMPRESSION 🌟"],
        reactions: ["You make introductions look effortless. 😎", "People will remember your presence long after you leave. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online shopping delivery service or every food delivery service?",
        options: ["SHOPPING DELIVERY 🛍️", "FOOD DELIVERY 🍔"],
        reactions: ["Your parcels are about to arrive with suspicious frequency. 😂", "Your cravings are officially getting VIP treatment. 😎"]
    },
    {
        question: "Would you rather always have the ability to stay disciplined or the ability to stay inspired?",
        options: ["UNBREAKABLE DISCIPLINE 🎯", "CONSTANT INSPIRATION 💡"],
        reactions: ["You keep showing up even when motivation disappears. 😎", "Your creativity is about to have no off switch. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh bread or free breakfast cereal?",
        options: ["FREE BREAD 🍞", "FREE CEREAL 🥣"],
        reactions: ["Your toast and sandwiches are sorted forever. 😎", "Breakfast will never be a difficult decision again. 😂"]
    },
    {
        question: "Would you rather always know when someone needs encouragement or when someone needs a break?",
        options: ["ENCOURAGE THEM 🔥", "LET THEM REST 🧘"],
        reactions: ["Your support could help someone take their next step. ❤️", "Sometimes the kindest thing is giving someone room to breathe. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who handles your online research or your online shopping?",
        options: ["ONLINE RESEARCH 🔎", "ONLINE SHOPPING 🛍️"],
        reactions: ["Every question is about to receive a proper investigation. 😎", "Your shopping list has officially become somebody else's job. 😂"]
    },
    {
        question: "Would you rather be able to instantly make a good choice under pressure or instantly recover from a stressful situation?",
        options: ["MAKE THE RIGHT CHOICE 🎯", "RECOVER FROM STRESS 🧘"],
        reactions: ["You stay sharp when everybody else starts panicking. 😎", "Your peace of mind always finds its way back. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online creative course or every online professional course?",
        options: ["CREATIVE COURSES 🎨", "PROFESSIONAL COURSES 💼"],
        reactions: ["Your imagination is about to become a serious skill. 😎", "Your career toolkit is getting a major upgrade. 😂"]
    },
    {
        question: "Would you rather always know the right thing to do when a friend is struggling or when a colleague is struggling?",
        options: ["HELP A FRIEND ❤️", "HELP A COLLEAGUE 🤝"],
        reactions: ["Friendship means showing up when things get hard. 🥹", "A supportive workplace can make all the difference. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh juice or free sparkling water?",
        options: ["FREE FRESH JUICE 🍊", "FREE SPARKLING WATER 🫧"],
        reactions: ["Your fridge is about to become a fruit paradise. 😎", "Bubbles for every occasion. Your hydration era is elite. 😂"]
    },
    {
        question: "Would you rather always have the courage to take the first step or the patience to finish what you start?",
        options: ["COURAGE TO START 🚀", "PATIENCE TO FINISH 🏁"],
        reactions: ["Every big journey begins with one brave move. ❤️", "Finishing is a skill. You're choosing to master it. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online travel guide or every online restaurant guide?",
        options: ["ALL TRAVEL GUIDES 🗺️", "ALL RESTAURANT GUIDES 🍽️"],
        reactions: ["Your next adventure will be planned like a professional expedition. 😎", "You'll never have to settle for a disappointing meal again. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who manages your household shopping or your personal shopping?",
        options: ["HOUSEHOLD SHOPPING 🛒", "PERSONAL SHOPPING 🛍️"],
        reactions: ["Your pantry will never run out of essentials. 😎", "Your wardrobe and wishlist are finally getting professional attention. 😂"]
    },
    {
        question: "Would you rather always know how to make a conversation meaningful or make a conversation fun?",
        options: ["MEANINGFUL CONVERSATIONS ❤️", "FUN CONVERSATIONS 😂"],
        reactions: ["You know how to go beyond small talk. 🥹", "People will always enjoy having you around. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free household cleaning products or free personal care products?",
        options: ["CLEANING PRODUCTS 🧽", "PERSONAL CARE PRODUCTS 🧴"],
        reactions: ["Your home is about to stay spotless without extra expense. 😎", "Your bathroom cabinet is getting a lifetime upgrade. 😂"]
    },
    {
        question: "Would you rather always know the best way to deal with failure or the best way to handle success?",
        options: ["HANDLE FAILURE 💪", "HANDLE SUCCESS 🏆"],
        reactions: ["Setbacks won't be the end of your story. ❤️", "Staying grounded when things go well is a real skill. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who handles your personal messages or your professional messages?",
        options: ["PERSONAL MESSAGES 💬", "PROFESSIONAL MESSAGES 📧"],
        reactions: ["Your social life is about to become very well-managed. 😂", "Your work inbox is finally getting the attention it needs. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online business tool or every online communication tool?",
        options: ["BUSINESS TOOLS 📈", "COMMUNICATION TOOLS 💬"],
        reactions: ["Your next project is about to have a serious advantage. 😎", "No more struggling to get your message across. 😂"]
    },
    {
        question: "Would you rather always know when to trust someone or when to give someone another chance?",
        options: ["KNOW WHO TO TRUST 🤝", "KNOW WHEN TO GIVE ANOTHER CHANCE ❤️"],
        reactions: ["Trust is precious. Protect it wisely. 😎", "People can grow, but your boundaries still matter. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh flowers or free scented oils?",
        options: ["FREE FLOWERS 💐", "FREE SCENTED OILS 🌸"],
        reactions: ["Your home will always have a little beauty in it. ❤️", "Your space is about to smell like a luxury retreat. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who makes your workday shorter or your weekends longer?",
        options: ["SHORTER WORKDAYS 💼", "LONGER WEEKENDS 🎉"],
        reactions: ["Clocking out early just became your everyday reality. 😎", "Three-day weekends would change your entire personality. 😂"]
    },
    {
        question: "Would you rather always have the ability to understand a new technology or teach a new technology to others?",
        options: ["UNDERSTAND NEW TECH 💻", "TEACH NEW TECH 🧑‍🏫"],
        reactions: ["Every new gadget is about to become your best friend. 😎", "You're about to become the person everyone calls for tech help. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online job platform or every online freelance platform?",
        options: ["JOB PLATFORMS 💼", "FREELANCE PLATFORMS 🧑‍💻"],
        reactions: ["Your next career opportunity is about to find you. 😎", "Your skills are about to open doors all over the world. 🔥"]
    },
    {
        question: "Would you rather always know how to make a good plan or how to adapt when a plan fails?",
        options: ["MAKE GREAT PLANS 📝", "ADAPT WHEN PLANS FAIL 🔄"],
        reactions: ["Your organisation skills are officially elite. 😎", "You don't panic when life changes the script. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh meat or free fresh seafood?",
        options: ["FREE MEAT 🍖", "FREE SEAFOOD 🦐"],
        reactions: ["Your grill and kitchen are about to be very busy. 😂", "Your seafood cravings have found a permanent sponsor. 😎"]
    },
    {
        question: "Would you rather always know how to encourage someone who has failed or someone who is afraid to try?",
        options: ["ENCOURAGE AFTER FAILURE ❤️", "ENCOURAGE THEM TO TRY 🔥"],
        reactions: ["Failure doesn't erase someone's potential. Remind them. 🥹", "Sometimes one little push is all someone needs. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online productivity course or every online leadership course?",
        options: ["PRODUCTIVITY COURSES ⚡", "LEADERSHIP COURSES 👑"],
        reactions: ["Your ability to get things done is about to become legendary. 😎", "Your leadership journey is getting a serious head start. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who helps you save more money or earn more money?",
        options: ["HELP ME SAVE 💰", "HELP ME EARN 📈"],
        reactions: ["Your savings account is about to become your favourite place. 😎", "Your income potential is getting a professional boost. 🔥"]
    },
    {
        question: "Would you rather always know when to speak honestly or when to speak kindly?",
        options: ["SPEAK HONESTLY 🗣️", "SPEAK KINDLY ❤️"],
        reactions: ["Truth matters, even when it isn't comfortable. 😎", "Kindness can make difficult truths easier to hear. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online music lesson or every online art lesson?",
        options: ["MUSIC LESSONS 🎹", "ART LESSONS 🎨"],
        reactions: ["Your musical talent is about to find its moment. 😎", "Your creative side is getting unlimited room to grow. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free home repairs or free vehicle repairs?",
        options: ["HOME REPAIRS 🏡", "VEHICLE REPAIRS 🚗"],
        reactions: ["Your house is officially protected from unexpected maintenance bills. 😎", "Your mechanic is about to become a distant memory. 😂"]
    },
    {
        question: "Would you rather always have the confidence to ask questions or the patience to listen to every answer?",
        options: ["ASK QUESTIONS ❓", "LISTEN TO ANSWERS 👂"],
        reactions: ["Curiosity will take you further than pretending to know. 😎", "Listening properly is a skill not everyone has. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who plans your fitness goals or your learning goals?",
        options: ["FITNESS GOALS 🏋️", "LEARNING GOALS 🎓"],
        reactions: ["Your health journey is about to become much more structured. 😎", "Your mind is getting a lifetime investment. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online cooking recipe or every online travel itinerary?",
        options: ["ALL RECIPES 🍳", "ALL TRAVEL ITINERARIES ✈️"],
        reactions: ["Your kitchen is about to become an international restaurant. 😂", "Every trip will have a plan before you even pack. 😎"]
    },
    {
        question: "Would you rather always know how to turn a difficult situation into an opportunity or a difficult conversation into a connection?",
        options: ["TURN PROBLEMS INTO OPPORTUNITIES 🚀", "TURN TALKS INTO CONNECTIONS ❤️"],
        reactions: ["You see possibilities where others see obstacles. 😎", "A good conversation can change a relationship. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh bread or free fresh pastries?",
        options: ["FREE FRESH BREAD 🍞", "FREE FRESH PASTRIES 🥐"],
        reactions: ["Your sandwiches and toast are sorted forever. 😎", "Your mornings are about to smell like a bakery. 😂"]
    },
    {
        question: "Would you rather always know the right way to support a friend or the right way to challenge a friend?",
        options: ["SUPPORT MY FRIEND ❤️", "CHALLENGE MY FRIEND 🔥"],
        reactions: ["Showing up matters more than having all the answers. 🥹", "Sometimes the best friends refuse to let you settle. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing course or every online technology course?",
        options: ["MARKETING COURSES 📣", "TECHNOLOGY COURSES 💻"],
        reactions: ["Your next campaign is about to have a serious strategy. 😎", "Your digital skills are getting a major upgrade. 😂"]
    },
    {
        question: "Would you rather always have the ability to make a good decision quickly or a great decision after careful thought?",
        options: ["DECIDE QUICKLY ⚡", "THINK IT THROUGH 🧠"],
        reactions: ["You trust your instincts and move with confidence. 😎", "You understand that some decisions deserve patience. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who handles your work tasks or your personal errands?",
        options: ["WORK TASKS 💼", "PERSONAL ERRANDS 🛒"],
        reactions: ["Your professional workload is about to become manageable. 😎", "Your free time is finally getting some protection. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh fruit or free bottled smoothies?",
        options: ["FREE FRESH FRUIT 🍎", "FREE SMOOTHIES 🥤"],
        reactions: ["Your fruit bowl is about to become a rainbow. 😎", "Healthy convenience has officially entered your life. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel appreciated or how to make someone feel respected?",
        options: ["SHOW APPRECIATION ❤️", "SHOW RESPECT 🤝"],
        reactions: ["People deserve to know when they matter. 🥹", "Respect is the foundation of every strong connection. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online design platform or every online video editing platform?",
        options: ["DESIGN PLATFORMS 🎨", "VIDEO EDITING PLATFORMS 🎬"],
        reactions: ["Your graphics are about to look professionally crafted. 😎", "Your next video is getting the full cinematic treatment. 😂"]
    },
    {
        question: "Would you rather always know when to take a risk in business or when to protect your business?",
        options: ["TAKE BUSINESS RISKS 🚀", "PROTECT MY BUSINESS 🛡️"],
        reactions: ["Growth sometimes requires a little courage. 🔥", "A smart business owner knows what needs protecting. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh vegetables or free fresh fruit juice?",
        options: ["FREE VEGETABLES 🥦", "FREE FRUIT JUICE 🍊"],
        reactions: ["Your meals are about to become a nutritionist's dream. 😎", "Your mornings are getting a refreshing upgrade. 😂"]
    },
    {
        question: "Would you rather always have the courage to admit you're wrong or the wisdom to recognise when you're wrong?",
        options: ["ADMIT I'M WRONG ❤️", "RECOGNISE I'M WRONG 🧠"],
        reactions: ["Owning your mistakes is a sign of real maturity. 🥹", "Self-awareness can save you from repeating the same mistakes. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who helps you become more organised or more creative?",
        options: ["MORE ORGANISED 📅", "MORE CREATIVE 🎨"],
        reactions: ["Your life is about to become beautifully structured. 😎", "Your imagination is getting a professional boost. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online financial planning tool or every online business planning tool?",
        options: ["FINANCIAL PLANNING TOOLS 💰", "BUSINESS PLANNING TOOLS 📊"],
        reactions: ["Your financial future is getting a proper roadmap. 😎", "Your next business idea is about to get some serious structure. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel comfortable or how to make someone feel confident?",
        options: ["MAKE THEM COMFORTABLE 🤗", "MAKE THEM CONFIDENT 🔥"],
        reactions: ["People can be themselves around you. That's special. ❤️", "You're helping people believe in their own abilities. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh milk or free yoghurt?",
        options: ["FREE MILK 🥛", "FREE YOGHURT 🥣"],
        reactions: ["Your breakfast routine is permanently sorted. 😎", "Your fridge is about to become a yoghurt paradise. 😂"]
    },
    {
        question: "Would you rather always know when to take the lead or when to let someone else lead?",
        options: ["TAKE THE LEAD 👑", "LET OTHERS LEAD 🤝"],
        reactions: ["You're ready to take responsibility when it matters. 😎", "Great leadership also means knowing when to step back. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online writing tool or every online research tool?",
        options: ["WRITING TOOLS ✍️", "RESEARCH TOOLS 🔎"],
        reactions: ["Your writing workflow is about to become unstoppable. 😎", "Every question you have is about to get a serious investigation. 😂"]
    },
    {
        question: "Would you rather always have the ability to make a good impression on your first day or leave a great impression on your last day?",
        options: ["FIRST DAY IMPRESSION ✨", "LAST DAY IMPRESSION 🌟"],
        reactions: ["You start every new chapter with confidence. 😎", "You know how to leave people remembering the good things. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free home internet or free mobile internet?",
        options: ["FREE HOME INTERNET 🏠", "FREE MOBILE INTERNET 📱"],
        reactions: ["Your home is now permanently connected. 😎", "Your connection follows you wherever you go. 😂"]
    },
    {
        question: "Would you rather always know how to solve a problem alone or how to find the right people to solve it with you?",
        options: ["SOLVE IT ALONE 🧠", "FIND THE RIGHT TEAM 🤝"],
        reactions: ["Your independence is a serious strength. 😎", "The right people can make impossible things possible. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online fitness coach or every online nutrition coach?",
        options: ["FITNESS COACHES 🏋️", "NUTRITION COACHES 🥗"],
        reactions: ["Your workouts are about to have professional guidance. 😎", "Your relationship with food is getting a serious upgrade. 😂"]
    },
    {
        question: "Would you rather always have the ability to stay calm during an argument or stay respectful during an argument?",
        options: ["STAY CALM 🧘", "STAY RESPECTFUL ❤️"],
        reactions: ["You refuse to let emotions take control. 😎", "You can disagree without losing your character. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who handles your shopping lists or your meal preparation?",
        options: ["SHOPPING LISTS 🛒", "MEAL PREPARATION 🍳"],
        reactions: ["You'll never forget the one thing you actually needed. 😂", "Your meals are about to be ready without the daily stress. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online career course or every online personal finance course?",
        options: ["CAREER COURSES 💼", "PERSONAL FINANCE COURSES 💰"],
        reactions: ["Your professional growth is about to accelerate. 😎", "Your money decisions are getting a much-needed upgrade. 😂"]
    },
    {
        question: "Would you rather always know the right way to celebrate someone's success or comfort someone after failure?",
        options: ["CELEBRATE THEIR SUCCESS 🎉", "COMFORT THEM AFTER FAILURE ❤️"],
        reactions: ["Being happy for others is a beautiful quality. 🥹", "Showing up when things go wrong means everything. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh vegetables or free fresh eggs?",
        options: ["FREE VEGETABLES 🥦", "FREE EGGS 🥚"],
        reactions: ["Your kitchen is about to become a healthy food paradise. 😎", "Breakfast is officially sorted for life. 😂"]
    },
    {
        question: "Would you rather always know when to make an important phone call or when to send an important message?",
        options: ["MAKE THE CALL 📞", "SEND THE MESSAGE 💬"],
        reactions: ["Your conversations are about to happen at exactly the right moment. 😎", "Every message will arrive with perfect timing. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online language tutor or every online academic tutor?",
        options: ["LANGUAGE TUTORS 🌍", "ACADEMIC TUTORS 📚"],
        reactions: ["You can learn to communicate with almost anyone. 😎", "Every difficult subject is about to become easier. 😂"]
    },
    {
        question: "Would you rather always know how to make a good plan for the future or make the most of the present?",
        options: ["PLAN THE FUTURE 🗺️", "ENJOY THE PRESENT ☀️"],
        reactions: ["You're building a future with intention. ❤️", "Life is happening now. You're choosing to enjoy it. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who helps you build a professional network or a personal support network?",
        options: ["PROFESSIONAL NETWORK 🤝", "PERSONAL SUPPORT NETWORK ❤️"],
        reactions: ["Your next opportunity could come from the right connection. 😎", "Having people who genuinely show up for you is priceless. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh fruit or free fresh bread?",
        options: ["FREE FRUIT 🍉", "FREE BREAD 🍞"],
        reactions: ["Your snack routine is about to become very colourful. 😎", "Every breakfast and sandwich is officially covered. 😂"]
    },
    {
        question: "Would you rather always have the confidence to ask for feedback or the patience to act on feedback?",
        options: ["ASK FOR FEEDBACK 🗣️", "ACT ON FEEDBACK 🎯"],
        reactions: ["Growth starts when you're willing to hear another perspective. ❤️", "Feedback only matters when you put it into action. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online presentation tool or every online spreadsheet tool?",
        options: ["PRESENTATION TOOLS 📊", "SPREADSHEET TOOLS 📈"],
        reactions: ["Your next presentation is about to look executive-level. 😎", "Your numbers and calculations are getting a serious upgrade. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult task manageable or a complicated idea understandable?",
        options: ["MAKE TASKS MANAGEABLE 🧩", "EXPLAIN COMPLEX IDEAS 🧠"],
        reactions: ["Big responsibilities no longer feel overwhelming. 😎", "You can make even the toughest topic sound simple. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh fish or free fresh chicken?",
        options: ["FREE FISH 🐟", "FREE CHICKEN 🍗"],
        reactions: ["Your seafood meals are officially sponsored. 😎", "Your favourite chicken dishes are sorted forever. 😂"]
    },
    {
        question: "Would you rather always know when to be brave or when to be careful?",
        options: ["BE BRAVE 🔥", "BE CAREFUL 🛡️"],
        reactions: ["Courage can open doors you never thought you'd reach. 😎", "Being careful can protect the future you're building. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online business networking event or every online professional conference?",
        options: ["BUSINESS NETWORKING 🤝", "PROFESSIONAL CONFERENCES 🎤"],
        reactions: ["Your next business connection could be one conversation away. 😎", "Your industry knowledge is about to become world-class. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who manages your work deadlines or your personal commitments?",
        options: ["WORK DEADLINES 📅", "PERSONAL COMMITMENTS ❤️"],
        reactions: ["No more last-minute work panic. Your calendar is safe. 😎", "Your personal life finally gets the attention it deserves. 🥹"]
    },
    {
        question: "Would you rather always know how to make a good first impression on a client or a new colleague?",
        options: ["IMPRESS A CLIENT 🤝", "IMPRESS A COLLEAGUE 🏢"],
        reactions: ["Your professional reputation is about to get a strong start. 😎", "Your new workplace relationships are off to a great beginning. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online financial calculator or every online business template?",
        options: ["FINANCIAL CALCULATORS 🧮", "BUSINESS TEMPLATES 📋"],
        reactions: ["Your financial decisions are about to become much clearer. 😎", "Your next business plan is practically writing itself. 😂"]
    },
    {
        question: "Would you rather always know when to take a break from work or when to push through a difficult task?",
        options: ["TAKE A BREAK 🧘", "PUSH THROUGH 💪"],
        reactions: ["Rest is part of the process. Don't feel guilty. ❤️", "You've got the determination to finish what matters. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh tomatoes or free fresh onions?",
        options: ["FREE TOMATOES 🍅", "FREE ONIONS 🧅"],
        reactions: ["Your stew and sauces are permanently sorted. 😎", "Your kitchen will never run out of its flavour foundation. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel proud of themselves or feel hopeful about their future?",
        options: ["MAKE THEM FEEL PROUD 🏆", "MAKE THEM FEEL HOPEFUL 🌈"],
        reactions: ["Sometimes people need reminding of how far they've come. ❤️", "A little hope can change someone's entire outlook. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online coding course or every online design course?",
        options: ["CODING COURSES 💻", "DESIGN COURSES 🎨"],
        reactions: ["Your technical skills are about to become seriously impressive. 😎", "Your creative eye is getting a professional upgrade. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who helps you find new clients or retain existing clients?",
        options: ["FIND NEW CLIENTS 📈", "RETAIN EXISTING CLIENTS 🤝"],
        reactions: ["Your pipeline is about to become very busy. 😎", "Strong relationships are the foundation of long-term success. ❤️"]
    },
    {
        question: "Would you rather always have the ability to stay motivated or the ability to stay consistent?",
        options: ["STAY MOTIVATED 🔥", "STAY CONSISTENT 🎯"],
        reactions: ["Your energy is always ready for the next challenge. 😎", "You keep showing up even when the excitement fades. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing tool or every online analytics tool?",
        options: ["MARKETING TOOLS 📣", "ANALYTICS TOOLS 📊"],
        reactions: ["Your campaigns are about to become seriously creative. 😎", "Your data is finally telling you exactly what's working. 😂"]
    },
    {
        question: "Would you rather always know how to make a strong argument or how to find common ground?",
        options: ["MAKE STRONG ARGUMENTS ⚖️", "FIND COMMON GROUND 🤝"],
        reactions: ["Your debating skills are about to become legendary. 😂", "Sometimes agreement is more powerful than winning. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh rice or free fresh pasta?",
        options: ["FREE RICE 🍚", "FREE PASTA 🍝"],
        reactions: ["Your meals are about to have a reliable foundation forever. 😎", "Your pasta nights are officially sponsored. 😂"]
    },
    {
        question: "Would you rather always know how to turn a bad experience into a good lesson or a good experience into a lasting memory?",
        options: ["LEARN FROM BAD EXPERIENCES 🧠", "PRESERVE GOOD MEMORIES ❤️"],
        reactions: ["You refuse to let a difficult moment go to waste. 😎", "The beautiful moments deserve to be remembered. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who handles your daily communications or your daily planning?",
        options: ["DAILY COMMUNICATIONS 💬", "DAILY PLANNING 📅"],
        reactions: ["Your inbox and messages are finally under control. 😎", "Every day is about to start with a clear direction. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business mentor or every online career mentor?",
        options: ["BUSINESS MENTORS 🚀", "CAREER MENTORS 💼"],
        reactions: ["Your entrepreneurial journey is getting serious guidance. 😎", "Your next professional move is about to become much clearer. ❤️"]
    },
    {
        question: "Would you rather always have the ability to make people feel welcome or the ability to make people feel inspired?",
        options: ["MAKE PEOPLE WELCOME 🤗", "INSPIRE PEOPLE 🔥"],
        reactions: ["You make every room feel a little more comfortable. ❤️", "Your words could be the spark someone needs. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh coffee or free fresh pastries?",
        options: ["FREE COFFEE ☕", "FREE PASTRIES 🥐"],
        reactions: ["Your mornings are officially running on premium fuel. 😎", "Your snack breaks have become bakery-level experiences. 😂"]
    },
    {
        question: "Would you rather always know how to make a good decision when you're tired or when you're under pressure?",
        options: ["DECIDE WELL WHEN TIRED 😴", "DECIDE WELL UNDER PRESSURE ⚡"],
        reactions: ["Your brain is still making good choices on low battery. 😂", "Pressure has officially become your playground. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online communication course or every online leadership course?",
        options: ["COMMUNICATION COURSES 🗣️", "LEADERSHIP COURSES 👑"],
        reactions: ["Your ability to connect with people is getting a major upgrade. 😎", "Your leadership potential is about to get some serious attention. 😂"]
    },
    {
        question: "Would you rather always know when to help someone or when to let them figure things out themselves?",
        options: ["STEP IN AND HELP 🤝", "LET THEM LEARN 🧠"],
        reactions: ["Your kindness can make someone's difficult day easier. ❤️", "Sometimes the best help is allowing someone to grow. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who handles your household repairs or your household shopping?",
        options: ["HOUSE REPAIRS 🔧", "HOUSE SHOPPING 🛒"],
        reactions: ["No more chasing repair people who never arrive. 😂", "Your home will never run out of essentials again. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online personal development course or every online entrepreneurship course?",
        options: ["PERSONAL DEVELOPMENT 🌱", "ENTREPRENEURSHIP 🚀"],
        reactions: ["Your growth journey is about to become a lifelong adventure. ❤️", "Your business ideas are getting the tools to become real. 😎"]
    },
    {
        question: "Would you rather always know how to make a difficult relationship healthier or a difficult workplace better?",
        options: ["HEALTHIER RELATIONSHIP ❤️", "BETTER WORKPLACE 🏢"],
        reactions: ["Healthy relationships require effort, honesty and care. 🥹", "A better work environment can change everyone's day. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh apples or free fresh bananas?",
        options: ["FREE APPLES 🍎", "FREE BANANAS 🍌"],
        reactions: ["Your snack drawer is about to become very healthy. 😎", "Smoothies, snacks and breakfast are all sorted. 😂"]
    },
    {
        question: "Would you rather always have the ability to explain your feelings clearly or understand someone else's feelings clearly?",
        options: ["EXPRESS MY FEELINGS ❤️", "UNDERSTAND THEIR FEELINGS 🧠"],
        reactions: ["No more struggling to put important emotions into words. 🥹", "Empathy is about to become your strongest skill. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online productivity app or every online finance app?",
        options: ["PRODUCTIVITY APPS ⚡", "FINANCE APPS 💰"],
        reactions: ["Your daily workflow is about to become ridiculously smooth. 😎", "Your financial life is getting a serious digital upgrade. 😂"]
    },
    {
        question: "Would you rather always know how to turn a difficult opportunity into success or a simple opportunity into something great?",
        options: ["MASTER DIFFICULT OPPORTUNITIES 🚀", "MAXIMISE SIMPLE OPPORTUNITIES 💡"],
        reactions: ["You're ready for the challenges that come with big wins. 😎", "You know that small beginnings can lead to great things. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily budget or your yearly financial goals?",
        options: ["DAILY BUDGET 💳", "YEARLY FINANCIAL GOALS 📈"],
        reactions: ["Every little expense is finally getting attention. 😎", "Your long-term plans are about to become much clearer. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online public speaking course or every online writing course?",
        options: ["PUBLIC SPEAKING 🎤", "WRITING COURSES ✍️"],
        reactions: ["You'll finally feel at home in front of an audience. 😎", "Your words are about to become much more powerful. ❤️"]
    },
    {
        question: "Would you rather always know the right way to respond to a compliment or the right way to respond to an apology?",
        options: ["RESPOND TO COMPLIMENTS 😊", "RESPOND TO APOLOGIES ❤️"],
        reactions: ["No more awkward 'no, it's nothing' replies. 😂", "You can accept an apology without ignoring your own feelings. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh vegetables or free fresh herbs?",
        options: ["FREE VEGETABLES 🥦", "FREE FRESH HERBS 🌿"],
        reactions: ["Your meals are getting healthier without extra cost. 😎", "Your cooking is about to smell and taste incredible. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online career resource or every online business resource?",
        options: ["CAREER RESOURCES 💼", "BUSINESS RESOURCES 📊"],
        reactions: ["Your professional journey has a lifetime support system. 😎", "Your next big business move is getting a serious advantage. 😂"]
    },
    {
        question: "Would you rather always know when to take a chance on someone or when to protect yourself?",
        options: ["TAKE THE CHANCE ❤️", "PROTECT MYSELF 🛡️"],
        reactions: ["Some of the best connections begin with a little trust. 🥹", "Your boundaries are there for a reason. Respect them. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who helps you build your savings or manage your investments?",
        options: ["BUILD MY SAVINGS 🏦", "MANAGE MY INVESTMENTS 📈"],
        reactions: ["Your emergency fund is about to become very healthy. 😎", "Your financial decisions are getting some serious structure. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online travel booking site or every online hotel booking site?",
        options: ["TRAVEL BOOKING SITES ✈️", "HOTEL BOOKING SITES 🏨"],
        reactions: ["Your next adventure is only a few clicks away. 😎", "Your accommodation options are about to become endless. 😂"]
    },
    {
        question: "Would you rather always have the courage to pursue a big dream or the patience to build it slowly?",
        options: ["COURAGE TO PURSUE IT 🔥", "PATIENCE TO BUILD IT 🧱"],
        reactions: ["Big dreams need brave people willing to start. ❤️", "Slow progress can still build something extraordinary. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh lemons or free fresh oranges?",
        options: ["FREE LEMONS 🍋", "FREE ORANGES 🍊"],
        reactions: ["Your drinks and meals are about to get a refreshing twist. 😂", "Fresh juice and healthy snacks for life. 😎"]
    },
    {
        question: "Would you rather always know how to make someone feel less alone or less afraid?",
        options: ["HELP THEM FEEL LESS ALONE ❤️", "HELP THEM FEEL LESS AFRAID 🛡️"],
        reactions: ["Sometimes simply being there is everything. 🥹", "Your reassurance could help someone take a brave step. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online photography tool or every online video editing tool?",
        options: ["PHOTO EDITING TOOLS 📸", "VIDEO EDITING TOOLS 🎬"],
        reactions: ["Your pictures are about to look professionally polished. 😎", "Your videos are getting the full creator treatment. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who manages your professional appointments or your personal appointments?",
        options: ["PROFESSIONAL APPOINTMENTS 💼", "PERSONAL APPOINTMENTS ❤️"],
        reactions: ["Your work calendar is finally getting some serious organisation. 😎", "Your personal commitments are no longer being forgotten. 😂"]
    },
    {
        question: "Would you rather always know when to push yourself or when to be kind to yourself?",
        options: ["PUSH MYSELF 🔥", "BE KIND TO MYSELF ❤️"],
        reactions: ["Your ambition is ready for the next level. 😎", "You deserve compassion, especially from yourself. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online job training programme or every online business training programme?",
        options: ["JOB TRAINING 💼", "BUSINESS TRAINING 🚀"],
        reactions: ["Your career skills are about to become highly competitive. 😎", "Your entrepreneurial journey is getting a serious head start. 😂"]
    },
    {
        question: "Would you rather always know the right way to handle a difficult customer or a difficult colleague?",
        options: ["HANDLE DIFFICULT CUSTOMERS 🤝", "HANDLE DIFFICULT COLLEAGUES 🏢"],
        reactions: ["Your customer service skills are about to become legendary. 😎", "Office politics will never catch you completely off guard. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh strawberries or free fresh grapes?",
        options: ["FREE STRAWBERRIES 🍓", "FREE GRAPES 🍇"],
        reactions: ["Your desserts and snacks are about to become elite. 😎", "Your fruit bowl is officially getting a luxury upgrade. 😂"]
    },
    {
        question: "Would you rather always have the ability to find common ground or the ability to stand firm on your principles?",
        options: ["FIND COMMON GROUND 🤝", "STAND BY MY PRINCIPLES 🧭"],
        reactions: ["You can bring people together without losing yourself. ❤️", "Your values are not up for negotiation. Respect. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online presentation course or every online communication course?",
        options: ["PRESENTATION COURSES 🎤", "COMMUNICATION COURSES 💬"],
        reactions: ["Your next presentation is about to command the room. 😎", "Your conversations are about to become clearer and stronger. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who helps you create a daily routine or a weekly routine?",
        options: ["DAILY ROUTINE 📅", "WEEKLY ROUTINE 🗓️"],
        reactions: ["Your mornings and evenings are finally getting structure. 😎", "Your entire week is about to become much easier to manage. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel encouraged or appreciated?",
        options: ["MAKE THEM FEEL ENCOURAGED 🔥", "MAKE THEM FEEL APPRECIATED ❤️"],
        reactions: ["A few words of encouragement can change someone's direction. 🥹", "People deserve to know that their effort matters. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online investment course or every online savings course?",
        options: ["INVESTMENT COURSES 📈", "SAVINGS COURSES 🏦"],
        reactions: ["Your understanding of growing money is about to level up. 😎", "Your ability to build financial security is getting stronger. 😂"]
    },
    {
        question: "Would you rather always have the patience to listen to criticism or the confidence to defend your work?",
        options: ["LISTEN TO CRITICISM 👂", "DEFEND MY WORK 🗣️"],
        reactions: ["You can learn without taking everything personally. ❤️", "You know the value of what you've worked hard to create. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh pineapple or free fresh watermelon?",
        options: ["FREE PINEAPPLE 🍍", "FREE WATERMELON 🍉"],
        reactions: ["Your fruit salads are about to become legendary. 😂", "Summer snacks are officially sorted for life. 😎"]
    },
    {
        question: "Would you rather always know the right way to start a difficult conversation or the right way to finish one?",
        options: ["START THE CONVERSATION 🗣️", "FINISH THE CONVERSATION 🤝"],
        reactions: ["The first words are no longer the hardest part. 😎", "You know how to leave a difficult conversation with clarity. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online business analytics tool or every online marketing research tool?",
        options: ["BUSINESS ANALYTICS 📊", "MARKETING RESEARCH 🔎"],
        reactions: ["Your business decisions are about to become data-driven. 😎", "Your next campaign will know exactly who it's talking to. 😂"]
    },
    {
        question: "Would you rather always have the ability to stay calm when criticised or stay confident when rejected?",
        options: ["CALM UNDER CRITICISM 🧘", "CONFIDENT AFTER REJECTION 💪"],
        reactions: ["Other people's opinions no longer control your emotions. 😎", "A no is not the end of your story. Keep moving. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who plans your shopping budget or your travel budget?",
        options: ["SHOPPING BUDGET 🛍️", "TRAVEL BUDGET ✈️"],
        reactions: ["Your shopping habits are about to become financially responsible. 😂", "Your next trip is getting a proper financial plan. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online business community or every online creative community?",
        options: ["BUSINESS COMMUNITIES 📈", "CREATIVE COMMUNITIES 🎨"],
        reactions: ["Your network is about to become full of ambitious people. 😎", "Your ideas are about to meet people who understand them. ❤️"]
    },
    {
        question: "Would you rather always know how to turn a stranger into a friend or a colleague into a trusted ally?",
        options: ["MAKE NEW FRIENDS 🫂", "BUILD WORK ALLIANCES 🤝"],
        reactions: ["You've never met a stranger you couldn't connect with. 😂", "Your workplace relationships are about to become powerful. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh carrots or free fresh cucumbers?",
        options: ["FREE CARROTS 🥕", "FREE CUCUMBERS 🥒"],
        reactions: ["Your snacks are about to become crunchy and healthy. 😂", "Your salads and refreshing drinks are sorted. 😎"]
    },
    {
        question: "Would you rather always know the best way to use your free time or the best way to use your money?",
        options: ["USE MY TIME WELL ⏳", "USE MY MONEY WELL 💰"],
        reactions: ["Your days are about to become much more intentional. 😎", "Your finances are finally working towards your goals. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online public speaking event or every online networking event?",
        options: ["PUBLIC SPEAKING EVENTS 🎤", "NETWORKING EVENTS 🤝"],
        reactions: ["Your confidence in front of an audience is about to grow. 😎", "Your next big connection could be waiting in that room. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who manages your subscriptions or your recurring payments?",
        options: ["SUBSCRIPTIONS 📱", "RECURRING PAYMENTS 💳"],
        reactions: ["No more forgotten streaming subscriptions draining your account. 😂", "Your monthly payments are finally under control. 😎"]
    },
    {
        question: "Would you rather always have the courage to ask for a second chance or the wisdom to give someone else one?",
        options: ["ASK FOR ANOTHER CHANCE ❤️", "GIVE SOMEONE ANOTHER CHANCE 🤝"],
        reactions: ["Everyone deserves an opportunity to show they've grown. 🥹", "Grace is powerful, but don't forget your boundaries. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online creative writing course or every online business writing course?",
        options: ["CREATIVE WRITING ✍️", "BUSINESS WRITING 💼"],
        reactions: ["Your imagination is about to find its voice. 😎", "Your emails and proposals are getting a professional upgrade. 😂"]
    },
    {
        question: "Would you rather always know how to make a good impression on a group or a one-on-one conversation?",
        options: ["IMPRESS A GROUP 👥", "IMPRESS ONE PERSON 🤝"],
        reactions: ["You can command a room without even trying. 😎", "You know how to make a personal connection count. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh mangoes or free fresh pineapples?",
        options: ["FREE MANGOES 🥭", "FREE PINEAPPLES 🍍"],
        reactions: ["Mango season is officially every season. 😎", "Your fruit bowl is about to become tropical paradise. 😂"]
    },
    {
        question: "Would you rather always know the right way to handle disappointment or the right way to handle unexpected success?",
        options: ["HANDLE DISAPPOINTMENT ❤️", "HANDLE SUCCESS 🏆"],
        reactions: ["You can feel disappointed without giving up. 🥹", "Staying grounded when life goes well is a beautiful skill. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online leadership community or every online entrepreneurship community?",
        options: ["LEADERSHIP COMMUNITIES 👑", "ENTREPRENEURSHIP COMMUNITIES 🚀"],
        reactions: ["Your leadership network is about to become very strong. 😎", "Your business ideas are about to meet ambitious minds. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who helps you become a better communicator or a better decision-maker?",
        options: ["BETTER COMMUNICATOR 🗣️", "BETTER DECISION-MAKER 🎯"],
        reactions: ["Your words are about to become clearer and more impactful. 😎", "Your choices are finally getting some serious structure. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online productivity newsletter or every online business newsletter?",
        options: ["PRODUCTIVITY NEWSLETTERS 📩", "BUSINESS NEWSLETTERS 📈"],
        reactions: ["Your inbox is about to become a source of useful ideas. 😎", "Your next business move might come from one email. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone to start or how to encourage someone not to quit?",
        options: ["HELP THEM START 🚀", "HELP THEM KEEP GOING 🔥"],
        reactions: ["Every big achievement begins with someone taking the first step. ❤️", "Your words could be the reason someone finishes strong. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh onions or free fresh peppers?",
        options: ["FREE ONIONS 🧅", "FREE PEPPERS 🌶️"],
        reactions: ["Your cooking foundation is permanently secured. 😂", "Every meal is about to have some serious heat. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online career coaching session or every online business coaching session?",
        options: ["CAREER COACHING 💼", "BUSINESS COACHING 🚀"],
        reactions: ["Your next career move is getting expert attention. 😎", "Your business journey is about to have a serious guide. 😂"]
    },
    {
        question: "Would you rather always know when to speak up for yourself or when to speak up for someone else?",
        options: ["STAND UP FOR MYSELF 💪", "STAND UP FOR OTHERS ❤️"],
        reactions: ["Your voice matters. Don't be afraid to use it. 😎", "Being an ally can make a bigger difference than you know. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online budgeting tool or every online investment tracker?",
        options: ["BUDGETING TOOLS 💰", "INVESTMENT TRACKERS 📈"],
        reactions: ["Your spending is about to become much more intentional. 😎", "You'll finally have a clear picture of how your investments are doing. 😂"]
    },
    {
        question: "Would you rather always have the patience to teach someone or the confidence to learn from someone?",
        options: ["TEACH SOMEONE 🧑‍🏫", "LEARN FROM SOMEONE 📚"],
        reactions: ["Passing knowledge on is a beautiful responsibility. ❤️", "Being willing to learn keeps you growing. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who handles your household shopping or your household organisation?",
        options: ["SHOPPING 🛒", "ORGANISATION 🏡"],
        reactions: ["Your grocery list is no longer your problem. 😂", "Everything finally has a place. Your home can breathe. 😎"]
    },
    {
        question: "Would you rather always know how to make a good impression during a presentation or during a negotiation?",
        options: ["PRESENTATION IMPRESSION 🎤", "NEGOTIATION IMPRESSION 🤝"],
        reactions: ["Your audience is about to remember every word. 😎", "Your next deal is going to start with serious confidence. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online customer service course or every online sales course?",
        options: ["CUSTOMER SERVICE COURSES 🤝", "SALES COURSES 📈"],
        reactions: ["Your ability to handle people is getting a serious upgrade. 😎", "Your sales game is about to become much sharper. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel respected or how to make someone feel supported?",
        options: ["MAKE THEM FEEL RESPECTED 🤝", "MAKE THEM FEEL SUPPORTED ❤️"],
        reactions: ["Respect makes every connection stronger. 😎", "Sometimes knowing someone has your back is everything. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh potatoes or free fresh sweet potatoes?",
        options: ["FREE POTATOES 🥔", "FREE SWEET POTATOES 🍠"],
        reactions: ["Your chips, fries and mash are sorted forever. 😂", "Your snacks and meals are about to get a sweet upgrade. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online negotiation course or every online conflict-resolution course?",
        options: ["NEGOTIATION COURSES 🤝", "CONFLICT-RESOLUTION COURSES ⚖️"],
        reactions: ["Your next deal is going to be a masterclass. 😎", "You can finally settle disagreements without unnecessary drama. 😂"]
    },
    {
        question: "Would you rather always know the right way to ask for help or the right way to offer help?",
        options: ["ASK FOR HELP 🤝", "OFFER HELP ❤️"],
        reactions: ["Knowing when you need support is a strength. 🥹", "Your kindness could make someone's day much easier. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh coconut or free fresh dates?",
        options: ["FREE COCONUT 🥥", "FREE DATES 🌴"],
        reactions: ["Your coconut cravings have secured lifetime funding. 😂", "Your snack cupboard is about to become a little more luxurious. 😎"]
    },
    {
        question: "Would you rather always know when to make a change or when to stay the course?",
        options: ["KNOW WHEN TO CHANGE 🔄", "KNOW WHEN TO STAY 🧭"],
        reactions: ["Growth sometimes starts with a brave decision. 😎", "Consistency is powerful when you're on the right path. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online business strategy course or every online marketing strategy course?",
        options: ["BUSINESS STRATEGY 📊", "MARKETING STRATEGY 📣"],
        reactions: ["Your next business plan is about to become much stronger. 😎", "Your campaigns are getting a serious strategic advantage. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily goals or your long-term goals?",
        options: ["DAILY GOALS 🎯", "LONG-TERM GOALS 🗺️"],
        reactions: ["Small wins are about to become part of your everyday routine. 😎", "Your future is getting a clear direction. ❤️"]
    },
    {
        question: "Would you rather always know how to make a difficult decision easier or a difficult conversation shorter?",
        options: ["EASIER DECISIONS 🧠", "SHORTER DIFFICULT CONVERSATIONS 🗣️"],
        reactions: ["Your mind can finally stop going in circles. 😎", "No more three-hour conversations that could have been ten minutes. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online public speaking coach or every online writing coach?",
        options: ["PUBLIC SPEAKING COACH 🎤", "WRITING COACH ✍️"],
        reactions: ["Your confidence on stage is about to become unstoppable. 😎", "Your words are getting the professional polish they deserve. 😂"]
    },
    {
        question: "Would you rather always have the courage to pursue a new opportunity or the patience to wait for the right opportunity?",
        options: ["PURSUE NEW OPPORTUNITIES 🚀", "WAIT FOR THE RIGHT ONE ⏳"],
        reactions: ["You don't let fear keep you from trying. 🔥", "You know that timing can matter as much as effort. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh lettuce or free fresh spinach?",
        options: ["FREE LETTUCE 🥬", "FREE SPINACH 🌿"],
        reactions: ["Your salads are officially sorted for life. 😂", "Your meals are getting a serious nutritional upgrade. 😎"]
    },
    {
        question: "Would you rather always know how to make someone feel confident or how to make someone feel capable?",
        options: ["BUILD THEIR CONFIDENCE 🔥", "HELP THEM FEEL CAPABLE 💪"],
        reactions: ["Sometimes people just need someone to believe in them. 🥹", "You're reminding them they have what it takes. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online project management tool or every online team communication tool?",
        options: ["PROJECT MANAGEMENT TOOLS 📋", "TEAM COMMUNICATION TOOLS 💬"],
        reactions: ["Your projects are about to run like clockwork. 😎", "Your team will finally stop losing important messages. 😂"]
    },
    {
        question: "Would you rather always know when to be direct or when to be diplomatic?",
        options: ["BE DIRECT 🗣️", "BE DIPLOMATIC 🤝"],
        reactions: ["No guessing games. You say exactly what needs to be said. 😎", "You can make a point without turning it into a fight. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh garlic or free fresh ginger?",
        options: ["FREE GARLIC 🧄", "FREE GINGER 🫚"],
        reactions: ["Your meals are about to have serious flavour. 😂", "Your drinks and recipes are getting a spicy upgrade. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online entrepreneurship podcast or every online career podcast?",
        options: ["ENTREPRENEURSHIP PODCASTS 🚀", "CAREER PODCASTS 💼"],
        reactions: ["Your next big business idea could be one episode away. 😎", "Your professional journey is getting plenty of inspiration. 😂"]
    },
    {
        question: "Would you rather always have the ability to recognise your own progress or recognise other people's progress?",
        options: ["SEE MY OWN PROGRESS 🥹", "SEE OTHERS' PROGRESS ❤️"],
        reactions: ["Don't overlook how far you've come. You're doing better than you think. ❤️", "Celebrating other people's growth is a beautiful quality. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your stress or your workload?",
        options: ["MANAGE MY STRESS 🧘", "MANAGE MY WORKLOAD 💼"],
        reactions: ["Your peace of mind deserves a permanent assistant. ❤️", "Your to-do list is finally getting some professional management. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online graphic design course or every online digital marketing course?",
        options: ["GRAPHIC DESIGN 🎨", "DIGITAL MARKETING 📣"],
        reactions: ["Your visual creativity is about to become a serious skill. 😎", "Your next campaign is getting the strategy it deserves. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel safe or how to make someone feel seen?",
        options: ["MAKE THEM FEEL SAFE 🛡️", "MAKE THEM FEEL SEEN 👀"],
        reactions: ["Being a safe person is one of the greatest gifts. ❤️", "Sometimes people just need to know they're not invisible. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh mushrooms or free fresh sweetcorn?",
        options: ["FREE MUSHROOMS 🍄", "FREE SWEETCORN 🌽"],
        reactions: ["Your pasta and stir-fries are getting a serious upgrade. 😂", "Your snacks and meals are about to become sweeter. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online sales training programme or every online customer retention programme?",
        options: ["SALES TRAINING 📈", "CUSTOMER RETENTION 🤝"],
        reactions: ["Your ability to close deals is about to improve. 😎", "Keeping great customers is the real long game. ❤️"]
    },
    {
        question: "Would you rather always know when to ask for feedback or when to give feedback?",
        options: ["ASK FOR FEEDBACK 👂", "GIVE FEEDBACK 🗣️"],
        reactions: ["You're willing to learn and improve. That's powerful. ❤️", "Your words can help someone see a better way forward. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh oranges or free fresh lemons?",
        options: ["FREE ORANGES 🍊", "FREE LEMONS 🍋"],
        reactions: ["Fresh juice every morning. Your fridge is thriving. 😎", "Your drinks and recipes are about to get a refreshing kick. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online leadership webinar or every online business webinar?",
        options: ["LEADERSHIP WEBINARS 👑", "BUSINESS WEBINARS 📈"],
        reactions: ["Your leadership knowledge is about to reach another level. 😎", "Your business ideas are getting expert attention. 😂"]
    },
    {
        question: "Would you rather always have the courage to be different or the confidence to be yourself?",
        options: ["BE DIFFERENT 🌈", "BE MYSELF ❤️"],
        reactions: ["Standing out takes courage. Keep owning it. 😎", "Being comfortable in your own skin is a real flex. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily spending or your monthly savings?",
        options: ["DAILY SPENDING 💳", "MONTHLY SAVINGS 🏦"],
        reactions: ["Every little purchase is finally getting some attention. 😂", "Your savings goals are about to become much easier to reach. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online business book or every online marketing book?",
        options: ["BUSINESS BOOKS 📚", "MARKETING BOOKS 📣"],
        reactions: ["Your business knowledge is about to become seriously impressive. 😎", "Your next campaign could be inspired by one great chapter. 😂"]
    },
    {
        question: "Would you rather always know the right way to respond to a difficult client or a difficult manager?",
        options: ["DIFFICULT CLIENT 🤝", "DIFFICULT MANAGER 🏢"],
        reactions: ["Your customer service skills are about to be tested at the highest level. 😂", "Office diplomacy is now your strongest weapon. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh watermelon or free fresh pineapple?",
        options: ["FREE WATERMELON 🍉", "FREE PINEAPPLE 🍍"],
        reactions: ["Every hot day is now a watermelon celebration. 😎", "Your fruit bowl is about to become a tropical paradise. 😂"]
    },
    {
        question: "Would you rather always know when to take responsibility or when to ask someone else to take responsibility?",
        options: ["TAKE RESPONSIBILITY 💪", "ASK OTHERS TO STEP UP 🤝"],
        reactions: ["Owning your part is how real growth begins. ❤️", "Accountability should never be a one-person job. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online business networking course or every online sales course?",
        options: ["NETWORKING COURSES 🤝", "SALES COURSES 📈"],
        reactions: ["Your professional circle is about to grow. 😎", "Your ability to communicate value is getting stronger. 😂"]
    },
    {
        question: "Would you rather always have the ability to make someone feel appreciated or the ability to make someone feel inspired?",
        options: ["MAKE THEM FEEL APPRECIATED ❤️", "MAKE THEM FEEL INSPIRED 🔥"],
        reactions: ["Never underestimate how much appreciation means. 🥹", "You could be the spark behind someone's next big move. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh pears or free fresh peaches?",
        options: ["FREE PEARS 🍐", "FREE PEACHES 🍑"],
        reactions: ["Your fruit bowl is about to become a little more interesting. 😂", "Sweet summer snacks for the rest of your life. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online communication tool or every online project management tool?",
        options: ["COMMUNICATION TOOLS 💬", "PROJECT MANAGEMENT TOOLS 📋"],
        reactions: ["Your conversations and collaboration are about to improve. 😎", "Every project finally has a plan and a deadline. 😂"]
    },
    {
        question: "Would you rather always know how to turn a difficult conversation into a productive one or a productive conversation into an action plan?",
        options: ["MAKE TALKS PRODUCTIVE 🗣️", "TURN TALKS INTO ACTION 📋"],
        reactions: ["You're turning tension into progress. That's a skill. 😎", "Ideas are finally leaving the meeting room and getting done. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who helps you find a new home or a new job?",
        options: ["FIND A NEW HOME 🏡", "FIND A NEW JOB 💼"],
        reactions: ["The perfect place to live is waiting for you. ❤️", "Your next career chapter is about to begin. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online public speaking resource or every online writing resource?",
        options: ["PUBLIC SPEAKING RESOURCES 🎤", "WRITING RESOURCES ✍️"],
        reactions: ["Your confidence in front of people is about to soar. 😎", "Your words are about to become sharper and more persuasive. 😂"]
    },
    {
        question: "Would you rather always have the ability to stay calm in uncertainty or stay hopeful in uncertainty?",
        options: ["STAY CALM 🧘", "STAY HOPEFUL 🌈"],
        reactions: ["You can face the unknown without losing your peace. ❤️", "Even when the path is unclear, you still believe good things are possible. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh apples or free fresh oranges?",
        options: ["FREE APPLES 🍎", "FREE ORANGES 🍊"],
        reactions: ["Your snacks are sorted and your doctor is impressed. 😂", "Fresh juice is about to become your permanent morning routine. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online business planning tool or every online financial planning tool?",
        options: ["BUSINESS PLANNING TOOLS 📊", "FINANCIAL PLANNING TOOLS 💰"],
        reactions: ["Your next big idea is getting a serious roadmap. 😎", "Your financial future is finally getting organised. 😂"]
    },
    {
        question: "Would you rather always know the right way to encourage someone who feels stuck or someone who feels lost?",
        options: ["HELP SOMEONE FEEL UNSTUCK 🔥", "HELP SOMEONE FIND DIRECTION 🧭"],
        reactions: ["Sometimes one small step is all someone needs. ❤️", "Helping someone find their way can change their life. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who manages your personal goals or your professional goals?",
        options: ["PERSONAL GOALS ❤️", "PROFESSIONAL GOALS 💼"],
        reactions: ["Your personal growth is finally getting a proper plan. 😎", "Your career ambitions are about to get serious attention. 🔥"]
    },
    {
        question: "Would you rather have unlimited free access to every online creative platform or every online learning platform?",
        options: ["CREATIVE PLATFORMS 🎨", "LEARNING PLATFORMS 🎓"],
        reactions: ["Your imagination is about to have unlimited tools. 😎", "Your curiosity has just been given a lifetime pass. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel valued or how to make someone feel understood?",
        options: ["MAKE THEM FEEL VALUED ❤️", "MAKE THEM FEEL UNDERSTOOD 🥹"],
        reactions: ["People deserve to know their presence matters. ❤️", "Sometimes understanding is the greatest form of love. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh strawberries or free fresh blueberries?",
        options: ["FREE STRAWBERRIES 🍓", "FREE BLUEBERRIES 🫐"],
        reactions: ["Your desserts are about to become restaurant-level. 😎", "Your breakfast bowls are getting a luxury upgrade. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing webinar or every online entrepreneurship webinar?",
        options: ["MARKETING WEBINARS 📣", "ENTREPRENEURSHIP WEBINARS 🚀"],
        reactions: ["Your campaigns are about to get some serious expert insight. 😎", "Your business ideas are about to meet the right knowledge. 😂"]
    },
    {
        question: "Would you rather always know when to be patient with someone or when to set a boundary with someone?",
        options: ["BE PATIENT ❤️", "SET A BOUNDARY 🛡️"],
        reactions: ["Everyone is growing at their own pace. Kindness matters. 🥹", "Protecting your peace is not selfish. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your travel plans or your daily schedule?",
        options: ["TRAVEL PLANS ✈️", "DAILY SCHEDULE 📅"],
        reactions: ["Your next adventure is about to be perfectly organised. 😎", "Your everyday life is finally getting some structure. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online technology tutorial or every online business tutorial?",
        options: ["TECH TUTORIALS 💻", "BUSINESS TUTORIALS 📈"],
        reactions: ["Every new tool is about to become easy to understand. 😎", "Your next business move is getting a knowledge boost. 😂"]
    },
    {
        question: "Would you rather always have the courage to ask for what you want or the wisdom to appreciate what you already have?",
        options: ["ASK FOR WHAT I WANT 🔥", "APPRECIATE WHAT I HAVE ❤️"],
        reactions: ["You deserve to pursue the things that matter to you. 😎", "Gratitude can make an ordinary day feel extraordinary. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh cherries or free fresh grapes?",
        options: ["FREE CHERRIES 🍒", "FREE GRAPES 🍇"],
        reactions: ["Your snack bowl is about to look very fancy. 😂", "Your fruit supply is officially endless. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online sales resource or every online customer service resource?",
        options: ["SALES RESOURCES 📈", "CUSTOMER SERVICE RESOURCES 🤝"],
        reactions: ["Your ability to communicate value is getting stronger. 😎", "Your people skills are about to become world-class. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel less stressed or more motivated?",
        options: ["REDUCE THEIR STRESS 🧘", "BOOST THEIR MOTIVATION 🔥"],
        reactions: ["Sometimes helping someone breathe easier is enough. ❤️", "You're about to become someone's biggest source of encouragement. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily tasks or your long-term projects?",
        options: ["DAILY TASKS 📋", "LONG-TERM PROJECTS 🏗️"],
        reactions: ["Your everyday responsibilities are finally under control. 😎", "Your biggest plans are getting a proper project manager. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business book or every online leadership book?",
        options: ["BUSINESS BOOKS 📚", "LEADERSHIP BOOKS 👑"],
        reactions: ["Your business knowledge is about to become seriously valuable. 😎", "Your leadership mindset is getting a lifelong upgrade. ❤️"]
    },
    {
        question: "Would you rather always have the ability to make a good decision when you're emotional or when you're under pressure?",
        options: ["DECIDE WELL WHEN EMOTIONAL ❤️", "DECIDE WELL UNDER PRESSURE ⚡"],
        reactions: ["Your feelings can exist without controlling every choice. 🥹", "Even when things get intense, your judgement stays sharp. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh peaches or free fresh mangoes?",
        options: ["FREE PEACHES 🍑", "FREE MANGOES 🥭"],
        reactions: ["Sweet summer flavours for the rest of your life. 😎", "Mango season is now officially permanent. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online professional development course or every online personal finance course?",
        options: ["PROFESSIONAL DEVELOPMENT 💼", "PERSONAL FINANCE 💰"],
        reactions: ["Your career is getting a lifetime learning advantage. 😎", "Your financial decisions are about to become much smarter. 😂"]
    },
    {
        question: "Would you rather always know when to encourage someone to speak or when to give them space to think?",
        options: ["ENCOURAGE THEM TO SPEAK 🗣️", "GIVE THEM SPACE 🤔"],
        reactions: ["Your support can help someone find their voice. ❤️", "Sometimes the best conversations need a little silence first. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who handles your work research or your personal research?",
        options: ["WORK RESEARCH 🔎", "PERSONAL RESEARCH 🧠"],
        reactions: ["Your next project is about to have a very strong foundation. 😎", "Every random curiosity is finally getting investigated. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online design resource or every online writing resource?",
        options: ["DESIGN RESOURCES 🎨", "WRITING RESOURCES ✍️"],
        reactions: ["Your next visual project is about to look incredible. 😎", "Your writing is getting all the tools it needs. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel hopeful or confident?",
        options: ["GIVE THEM HOPE 🌈", "BUILD THEIR CONFIDENCE 🔥"],
        reactions: ["Hope can help someone keep moving when things get hard. ❤️", "You're helping someone believe in their own ability. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh tomatoes or free fresh peppers?",
        options: ["FREE TOMATOES 🍅", "FREE PEPPERS 🌶️"],
        reactions: ["Your sauces and stews are sorted for life. 😎", "Every meal is about to have a little extra personality. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online entrepreneurship resource or every online career resource?",
        options: ["ENTREPRENEURSHIP RESOURCES 🚀", "CAREER RESOURCES 💼"],
        reactions: ["Your business ideas are about to get serious support. 😎", "Your next professional opportunity is getting closer. 😂"]
    },
    {
        question: "Would you rather always have the ability to make someone feel respected or the ability to make someone feel safe?",
        options: ["MAKE THEM FEEL RESPECTED 🤝", "MAKE THEM FEEL SAFE 🛡️"],
        reactions: ["Respect is the foundation of every healthy relationship. ❤️", "Being a safe person is something truly special. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who manages your monthly goals or your yearly goals?",
        options: ["MONTHLY GOALS 📅", "YEARLY GOALS 🗓️"],
        reactions: ["Your progress is about to be measured one month at a time. 😎", "Your bigger picture finally has a dedicated planner. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online public speaking resource or every online leadership resource?",
        options: ["PUBLIC SPEAKING 🎤", "LEADERSHIP RESOURCES 👑"],
        reactions: ["Your confidence on stage is about to become unstoppable. 😎", "You're building the skills to lead people well. ❤️"]
    },
    {
        question: "Would you rather always know how to make a difficult situation less stressful or a difficult decision less confusing?",
        options: ["REDUCE THE STRESS 🧘", "CLEAR THE CONFUSION 🧠"],
        reactions: ["You're bringing calm into situations that need it most. ❤️", "Clarity is about to replace all that overthinking. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh bananas or free fresh apples?",
        options: ["FREE BANANAS 🍌", "FREE APPLES 🍎"],
        reactions: ["Your smoothies and snacks are sorted forever. 😎", "Your fruit bowl is about to become an everyday classic. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online productivity course or every online leadership resource?",
        options: ["PRODUCTIVITY COURSES ⚡", "LEADERSHIP RESOURCES 👑"],
        reactions: ["Your ability to get things done is about to level up. 😎", "Your leadership journey is getting a serious boost. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel supported or how to make someone feel understood?",
        options: ["SUPPORT THEM ❤️", "UNDERSTAND THEM 🧠"],
        reactions: ["Knowing someone has your back can change everything. 🥹", "Sometimes being understood is the greatest comfort. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who helps you build your professional skills or your personal skills?",
        options: ["PROFESSIONAL SKILLS 💼", "PERSONAL SKILLS 🌱"],
        reactions: ["Your career toolkit is about to become much stronger. 😎", "Personal growth is a lifelong investment. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing resource or every online sales resource?",
        options: ["MARKETING RESOURCES 📣", "SALES RESOURCES 📈"],
        reactions: ["Your next campaign is getting a serious creative boost. 😎", "Your ability to turn interest into action is about to improve. 😂"]
    },
    {
        question: "Would you rather always know the right way to respond to a difficult question or a difficult situation?",
        options: ["ANSWER DIFFICULT QUESTIONS ❓", "HANDLE DIFFICULT SITUATIONS 🧩"],
        reactions: ["No question is going to catch you completely off guard. 😎", "You're becoming the calm person everyone needs in a crisis. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh grapes or free fresh strawberries?",
        options: ["FREE GRAPES 🍇", "FREE STRAWBERRIES 🍓"],
        reactions: ["Your snack bowl is officially overflowing. 😂", "Your desserts are about to become five-star creations. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online career development tool or every online business development tool?",
        options: ["CAREER DEVELOPMENT TOOLS 💼", "BUSINESS DEVELOPMENT TOOLS 🚀"],
        reactions: ["Your professional growth is getting all the support it needs. 😎", "Your next business move is about to become much more strategic. 😂"]
    },
    {
        question: "Would you rather always know when to make a difficult decision or when to delay a difficult decision?",
        options: ["MAKE THE DECISION 🎯", "DELAY THE DECISION ⏳"],
        reactions: ["Sometimes you just have to trust yourself and move. 😎", "A little more information can make all the difference. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who manages your weekly budget or your yearly savings plan?",
        options: ["WEEKLY BUDGET 💳", "YEARLY SAVINGS PLAN 🏦"],
        reactions: ["Your everyday spending is finally getting some discipline. 😂", "Your long-term financial goals are getting a serious head start. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online creative writing resource or every online business writing resource?",
        options: ["CREATIVE WRITING RESOURCES ✍️", "BUSINESS WRITING RESOURCES 💼"],
        reactions: ["Your storytelling skills are about to become incredible. 😎", "Your proposals and professional messages are getting sharper. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone to be brave or to be patient?",
        options: ["ENCOURAGE COURAGE 🔥", "ENCOURAGE PATIENCE ❤️"],
        reactions: ["Sometimes the bravest thing is simply taking the first step. 🥹", "Good things can take time. Reminding people of that matters. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh mangoes or free fresh oranges?",
        options: ["FREE MANGOES 🥭", "FREE ORANGES 🍊"],
        reactions: ["Mango season has officially become a permanent lifestyle. 😂", "Fresh juice and healthy snacks for life. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online business leadership resource or every online team management resource?",
        options: ["BUSINESS LEADERSHIP 👑", "TEAM MANAGEMENT 🤝"],
        reactions: ["Your leadership mindset is about to become much stronger. 😎", "Your ability to bring people together is getting an upgrade. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel appreciated or how to make someone feel encouraged?",
        options: ["SHOW APPRECIATION ❤️", "GIVE ENCOURAGEMENT 🔥"],
        reactions: ["Never underestimate the power of making someone feel valued. 🥹", "Your words might be exactly what someone needs to keep going. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who manages your online security or your personal finances?",
        options: ["ONLINE SECURITY 🔐", "PERSONAL FINANCES 💰"],
        reactions: ["Your accounts are finally getting the protection they deserve. 😎", "Your money is about to have a very organised life. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online project planning course or every online time management course?",
        options: ["PROJECT PLANNING 📋", "TIME MANAGEMENT ⏰"],
        reactions: ["Your projects are about to have clear goals and deadlines. 😎", "Your days are finally getting the attention they deserve. 😂"]
    },
    {
        question: "Would you rather always know when to be ambitious or when to be grateful?",
        options: ["BE AMBITIOUS 🚀", "BE GRATEFUL ❤️"],
        reactions: ["Your dreams deserve effort and courage. 🔥", "Gratitude makes even ordinary moments feel rich. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh pineapples or free fresh watermelons?",
        options: ["FREE PINEAPPLES 🍍", "FREE WATERMELONS 🍉"],
        reactions: ["Your fruit salads are about to become legendary. 😎", "Every hot day now has the perfect snack waiting. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online personal finance resource or every online business finance resource?",
        options: ["PERSONAL FINANCE 💰", "BUSINESS FINANCE 📊"],
        reactions: ["Your own financial future is getting a serious upgrade. 😎", "Your business numbers are about to become much easier to understand. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult task easier or a difficult person easier to work with?",
        options: ["MAKE TASKS EASIER ⚡", "WORK WITH DIFFICULT PEOPLE 🤝"],
        reactions: ["Your workload is about to become much less intimidating. 😎", "Office drama is about to meet its match. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your work-life balance or your spending habits?",
        options: ["WORK-LIFE BALANCE ⚖️", "SPENDING HABITS 💳"],
        reactions: ["Your personal time is finally getting the respect it deserves. ❤️", "Your bank account is about to become much happier. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing analytics course or every online business analytics course?",
        options: ["MARKETING ANALYTICS 📣", "BUSINESS ANALYTICS 📊"],
        reactions: ["You'll know exactly which campaigns are working. 😎", "Your business decisions are about to become much smarter. 😂"]
    },
    {
        question: "Would you rather always know the right way to apologise or the right way to forgive?",
        options: ["APOLOGISE PROPERLY ❤️", "FORGIVE PROPERLY 🕊️"],
        reactions: ["A sincere apology can be the beginning of healing. 🥹", "Forgiveness can free you from carrying old pain. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh cucumbers or free fresh carrots?",
        options: ["FREE CUCUMBERS 🥒", "FREE CARROTS 🥕"],
        reactions: ["Your salads and refreshing snacks are sorted forever. 😎", "Your crunchy snack supply is officially secured. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business communication resource or every online negotiation resource?",
        options: ["BUSINESS COMMUNICATION 💬", "NEGOTIATION RESOURCES 🤝"],
        reactions: ["Your professional conversations are about to become much stronger. 😎", "Your next negotiation is going to be a masterclass. 😂"]
    },
    {
        question: "Would you rather always know when to ask a difficult question or when to give a difficult answer?",
        options: ["ASK THE QUESTION ❓", "GIVE THE ANSWER 🗣️"],
        reactions: ["You have the courage to ask what everyone else is avoiding. 😎", "Honesty can be uncomfortable, but it matters. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who handles your personal development plan or your professional development plan?",
        options: ["PERSONAL DEVELOPMENT 🌱", "PROFESSIONAL DEVELOPMENT 💼"],
        reactions: ["Your growth outside work deserves attention too. ❤️", "Your career is getting a clear and ambitious roadmap. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online creative design tool or every online video creation tool?",
        options: ["DESIGN TOOLS 🎨", "VIDEO CREATION TOOLS 🎬"],
        reactions: ["Your graphics are about to become impossible to ignore. 😎", "Your next video is getting the full creator treatment. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel less worried or more confident?",
        options: ["REDUCE THEIR WORRY 🧘", "BUILD THEIR CONFIDENCE 🔥"],
        reactions: ["A little reassurance can make a huge difference. ❤️", "You're helping someone believe they can do hard things. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh lemons or free fresh limes?",
        options: ["FREE LEMONS 🍋", "FREE LIMES 🍈"],
        reactions: ["Your drinks and recipes are getting a refreshing upgrade. 😎", "Your cooking is about to have a citrus-powered personality. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online career networking resource or every online business networking resource?",
        options: ["CAREER NETWORKING 🤝", "BUSINESS NETWORKING 🚀"],
        reactions: ["Your professional circle is about to grow in the right direction. 😎", "Your next business connection could be one message away. 😂"]
    },
    {
        question: "Would you rather always know how to make a good impression during a meeting or during a social event?",
        options: ["MEETING IMPRESSION 💼", "SOCIAL EVENT IMPRESSION 🎉"],
        reactions: ["Your next meeting is about to remember your contribution. 😎", "Your social presence is getting a serious upgrade. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who manages your household schedule or your personal schedule?",
        options: ["HOUSEHOLD SCHEDULE 🏡", "PERSONAL SCHEDULE 📅"],
        reactions: ["The whole household is finally operating on one plan. 😎", "Your personal commitments are no longer getting lost in the chaos. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online learning community or every online professional community?",
        options: ["LEARNING COMMUNITIES 📚", "PROFESSIONAL COMMUNITIES 💼"],
        reactions: ["Your curiosity is about to find its people. ❤️", "Your career network is getting a serious upgrade. 😎"]
    },
    {
        question: "Would you rather always know how to turn a disagreement into understanding or a misunderstanding into an apology?",
        options: ["TURN DISAGREEMENTS INTO UNDERSTANDING 🤝", "TURN MISUNDERSTANDINGS INTO APOLOGIES ❤️"],
        reactions: ["You know how to find common ground without losing your values. 😎", "A sincere apology can clear up a lot of unnecessary hurt. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh sweet potatoes or free fresh yams?",
        options: ["FREE SWEET POTATOES 🍠", "FREE YAMS 🍠"],
        reactions: ["Your meals and snacks are about to be sorted forever. 😎", "Your favourite yam dishes are now permanently funded. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business productivity tool or every online business strategy tool?",
        options: ["BUSINESS PRODUCTIVITY TOOLS ⚡", "BUSINESS STRATEGY TOOLS 📊"],
        reactions: ["Your everyday business operations are getting smoother. 😎", "Your long-term plans are about to become much stronger. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone to take a risk or encourage someone to be patient?",
        options: ["ENCOURAGE THEM TO TAKE A RISK 🔥", "ENCOURAGE THEM TO BE PATIENT ❤️"],
        reactions: ["Sometimes the biggest reward comes after a brave step. 😎", "Patience can protect people from rushing into the wrong thing. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who manages your professional contacts or your personal contacts?",
        options: ["PROFESSIONAL CONTACTS 📇", "PERSONAL CONTACTS ❤️"],
        reactions: ["Your business relationships are about to become much easier to manage. 😎", "You'll never forget to check in on someone important again. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online business course or every online communication course?",
        options: ["BUSINESS COURSES 🚀", "COMMUNICATION COURSES 💬"],
        reactions: ["Your business knowledge is getting a lifetime upgrade. 😎", "Your ability to connect with people is about to become exceptional. 😂"]
    },
    {
        question: "Would you rather always know when to take a step back or when to step forward?",
        options: ["STEP BACK 🕊️", "STEP FORWARD 🚀"],
        reactions: ["Sometimes distance gives you the clarity you need. ❤️", "The right moment to move forward can change everything. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh coconut water or free fresh orange juice?",
        options: ["FREE COCONUT WATER 🥥", "FREE ORANGE JUICE 🍊"],
        reactions: ["Your hydration game is about to become tropical. 😎", "Fresh orange juice every morning? That's a beautiful life. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business planning course or every online leadership course?",
        options: ["BUSINESS PLANNING 📊", "LEADERSHIP COURSES 👑"],
        reactions: ["Your next business idea is getting a serious roadmap. 😎", "Your ability to guide and inspire people is about to grow. ❤️"]
    },
    {
        question: "Would you rather always know how to make someone feel comfortable in a new environment or confident in a new challenge?",
        options: ["HELP THEM FEEL COMFORTABLE 🤗", "HELP THEM FEEL CONFIDENT 🔥"],
        reactions: ["You make unfamiliar places feel a little more like home. ❤️", "You're helping someone face something they once feared. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily spending or your long-term investments?",
        options: ["DAILY SPENDING 💳", "LONG-TERM INVESTMENTS 📈"],
        reactions: ["Your everyday expenses are finally getting some discipline. 😂", "Your financial future is getting a proper strategy. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online photography course or every online videography course?",
        options: ["PHOTOGRAPHY COURSES 📸", "VIDEOGRAPHY COURSES 🎥"],
        reactions: ["Your pictures are about to become seriously impressive. 😎", "Your video storytelling skills are getting a professional upgrade. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult relationship healthier or a difficult team stronger?",
        options: ["HEALTHIER RELATIONSHIPS ❤️", "STRONGER TEAMS 🤝"],
        reactions: ["Healthy connections are worth the effort. 🥹", "A strong team can accomplish incredible things together. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh beans or free fresh corn?",
        options: ["FREE BEANS 🫘", "FREE CORN 🌽"],
        reactions: ["Your favourite bean dishes are now sorted for life. 😎", "Your snacks and meals are getting a sweet upgrade. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online professional writing course or every online business writing course?",
        options: ["PROFESSIONAL WRITING ✍️", "BUSINESS WRITING 💼"],
        reactions: ["Your reports and emails are about to become much sharper. 😎", "Your proposals are getting the professional polish they deserve. 😂"]
    },
    {
        question: "Would you rather always know when to ask for more information or when to trust what you already know?",
        options: ["ASK FOR MORE INFORMATION 🔎", "TRUST WHAT I KNOW 🧠"],
        reactions: ["Curiosity can prevent a lot of unnecessary mistakes. 😎", "Sometimes confidence means trusting the knowledge you've built. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your professional reputation or your personal reputation?",
        options: ["PROFESSIONAL REPUTATION 💼", "PERSONAL REPUTATION ❤️"],
        reactions: ["Your work and achievements are about to speak for themselves. 😎", "The way people experience you outside work matters too. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing strategy resource or every online sales strategy resource?",
        options: ["MARKETING STRATEGY 📣", "SALES STRATEGY 📈"],
        reactions: ["Your next campaign is getting a serious advantage. 😎", "Your sales approach is about to become much more intentional. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel appreciated after a difficult day or encouraged before a difficult day?",
        options: ["APPRECIATE THEM AFTER ❤️", "ENCOURAGE THEM BEFORE 🔥"],
        reactions: ["A little recognition can make a hard day feel worthwhile. 🥹", "A few encouraging words can give someone the courage to face what's coming. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh yoghurt or free fresh ice cream?",
        options: ["FREE YOGHURT 🥣", "FREE ICE CREAM 🍦"],
        reactions: ["Your breakfast and snacks are permanently sorted. 😎", "Every difficult day now has a frozen solution. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business communication tool or every online customer service tool?",
        options: ["BUSINESS COMMUNICATION 💬", "CUSTOMER SERVICE TOOLS 🤝"],
        reactions: ["Your team conversations are about to become much smoother. 😎", "Your customers are getting the best version of your service. 😂"]
    },
    {
        question: "Would you rather always know how to make a good decision when you're excited or when you're disappointed?",
        options: ["DECIDE WELL WHEN EXCITED 🎉", "DECIDE WELL WHEN DISAPPOINTED 🥲"],
        reactions: ["You won't let excitement rush you into the wrong move. 😎", "Disappointment won't be making your decisions for you. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who helps you plan your career or your retirement?",
        options: ["CAREER PLANNING 💼", "RETIREMENT PLANNING 🌴"],
        reactions: ["Your next professional chapter is getting a clear direction. 😎", "Future you is already appreciating this decision. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online creative business resource or every online financial business resource?",
        options: ["CREATIVE BUSINESS RESOURCES 🎨", "FINANCIAL BUSINESS RESOURCES 💰"],
        reactions: ["Your ideas are about to meet the tools they need to grow. 😎", "Your business finances are finally getting some serious attention. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone who feels overwhelmed or someone who feels unmotivated?",
        options: ["HELP THEM FEEL LESS OVERWHELMED 🧘", "HELP THEM FEEL MOTIVATED 🔥"],
        reactions: ["Sometimes the best thing is helping someone take one step at a time. ❤️", "Your encouragement could be the spark that gets them moving again. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh tomatoes or free fresh cucumbers?",
        options: ["FREE TOMATOES 🍅", "FREE CUCUMBERS 🥒"],
        reactions: ["Your sauces, stews and salads are permanently sorted. 😎", "Your refreshing snacks are about to become unlimited. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online leadership podcast or every online business podcast?",
        options: ["LEADERSHIP PODCASTS 👑", "BUSINESS PODCASTS 🚀"],
        reactions: ["Your leadership mindset is getting a daily upgrade. 😎", "Your next big idea might come from your next listen. 😂"]
    },
    {
        question: "Would you rather always know how to handle a difficult colleague or a difficult customer?",
        options: ["HANDLE THE COLLEAGUE 🏢", "HANDLE THE CUSTOMER 🤝"],
        reactions: ["Workplace diplomacy is about to become your speciality. 😂", "Your customer service skills are getting tested at the highest level. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who helps you build better spending habits or better saving habits?",
        options: ["BETTER SPENDING HABITS 💳", "BETTER SAVING HABITS 🏦"],
        reactions: ["Your purchases are finally getting some serious thought. 😎", "Your future goals are about to become much easier to fund. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business research tool or every online market research tool?",
        options: ["BUSINESS RESEARCH 🔎", "MARKET RESEARCH 📊"],
        reactions: ["Your next business decision is getting a stronger foundation. 😎", "You'll finally understand exactly what your audience wants. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel less anxious or more hopeful?",
        options: ["REDUCE THEIR ANXIETY 🧘", "GIVE THEM HOPE 🌈"],
        reactions: ["A little calm can make a difficult moment easier. ❤️", "Hope can remind someone that their story isn't over. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh apples or free fresh pears?",
        options: ["FREE APPLES 🍎", "FREE PEARS 🍐"],
        reactions: ["Your snack routine is officially healthy and sorted. 😎", "Your fruit bowl is about to become a little more interesting. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online career planning tool or every online personal development tool?",
        options: ["CAREER PLANNING TOOLS 💼", "PERSONAL DEVELOPMENT TOOLS 🌱"],
        reactions: ["Your professional future is getting a proper roadmap. 😎", "Your personal growth journey is getting some serious support. ❤️"]
    },
    {
        question: "Would you rather always know when to make a bold move or when to make a careful move?",
        options: ["MAKE THE BOLD MOVE 🚀", "MAKE THE CAREFUL MOVE 🛡️"],
        reactions: ["Sometimes courage is the difference between wishing and achieving. 🔥", "A thoughtful move can protect everything you've worked for. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your business appointments or your personal appointments?",
        options: ["BUSINESS APPOINTMENTS 💼", "PERSONAL APPOINTMENTS ❤️"],
        reactions: ["Your professional schedule is finally getting some structure. 😎", "Your personal life is no longer being squeezed between meetings. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business management resource or every online project management resource?",
        options: ["BUSINESS MANAGEMENT 📊", "PROJECT MANAGEMENT 📋"],
        reactions: ["Your business operations are about to become much smoother. 😎", "Your projects are finally getting clear direction and deadlines. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel confident after failure or hopeful after disappointment?",
        options: ["RESTORE THEIR CONFIDENCE 💪", "RESTORE THEIR HOPE 🌈"],
        reactions: ["One failure doesn't erase everything they're capable of. ❤️", "Sometimes hope is exactly what someone needs to try again. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh mangoes or free fresh bananas?",
        options: ["FREE MANGOES 🥭", "FREE BANANAS 🍌"],
        reactions: ["Mango season is officially your permanent reality. 😂", "Your smoothies and snacks are sorted for life. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing course or every online sales course?",
        options: ["MARKETING COURSES 📣", "SALES COURSES 📈"],
        reactions: ["Your next campaign is about to become much more strategic. 😎", "Your ability to turn conversations into results is getting stronger. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult decision with confidence or a difficult conversation with kindness?",
        options: ["DECIDE WITH CONFIDENCE 🎯", "SPEAK WITH KINDNESS ❤️"],
        reactions: ["Trusting your judgement is a skill worth building. 😎", "Kindness can make even the hardest truth easier to hear. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily responsibilities or your long-term plans?",
        options: ["DAILY RESPONSIBILITIES 📋", "LONG-TERM PLANS 🗺️"],
        reactions: ["Your everyday life is about to become much less chaotic. 😎", "Your future finally has a dedicated project manager. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online finance webinar or every online entrepreneurship webinar?",
        options: ["FINANCE WEBINARS 💰", "ENTREPRENEURSHIP WEBINARS 🚀"],
        reactions: ["Your money knowledge is about to become seriously impressive. 😎", "Your business ideas are getting expert attention. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone to believe in themselves or believe in their future?",
        options: ["BELIEVE IN THEMSELVES ❤️", "BELIEVE IN THEIR FUTURE 🌈"],
        reactions: ["Sometimes people need reminding of how capable they already are. 🥹", "A little hope can make tomorrow feel possible again. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh pineapples or free fresh mangoes?",
        options: ["FREE PINEAPPLES 🍍", "FREE MANGOES 🥭"],
        reactions: ["Your tropical fruit supply is officially secured. 😎", "Mango season has become a permanent celebration. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online professional networking resource or every online business networking resource?",
        options: ["PROFESSIONAL NETWORKING 🤝", "BUSINESS NETWORKING 🚀"],
        reactions: ["Your career connections are about to grow in the right direction. 😎", "Your next business partnership could be one introduction away. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult person feel respected or a difficult situation feel manageable?",
        options: ["SHOW THEM RESPECT 🤝", "MAKE THE SITUATION MANAGEABLE 🧩"],
        reactions: ["Respect can open doors that arguments keep closed. ❤️", "You're finding a way forward when everything feels complicated. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who helps you organise your finances or your career?",
        options: ["ORGANISE MY FINANCES 💰", "ORGANISE MY CAREER 💼"],
        reactions: ["Your money finally has a clear direction. 😎", "Your professional journey is getting a serious roadmap. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business productivity resource or every online personal productivity resource?",
        options: ["BUSINESS PRODUCTIVITY ⚡", "PERSONAL PRODUCTIVITY 🎯"],
        reactions: ["Your work processes are about to become much more efficient. 😎", "Your personal goals are finally getting the attention they deserve. 😂"]
    },
    {
        question: "Would you rather always know when to give advice or when to simply listen?",
        options: ["GIVE ADVICE 🧠", "JUST LISTEN 👂"],
        reactions: ["Your wisdom could help someone see a way forward. ❤️", "Sometimes people don't need solutions. They just need you. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh oranges or free fresh pineapples?",
        options: ["FREE ORANGES 🍊", "FREE PINEAPPLES 🍍"],
        reactions: ["Fresh juice is now a permanent part of your life. 😎", "Your fruit bowl is about to become a tropical paradise. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online career coaching resource or every online leadership coaching resource?",
        options: ["CAREER COACHING 💼", "LEADERSHIP COACHING 👑"],
        reactions: ["Your next professional step is getting expert guidance. 😎", "Your ability to lead people is about to become much stronger. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel appreciated for their effort or recognised for their achievements?",
        options: ["APPRECIATE THEIR EFFORT ❤️", "RECOGNISE THEIR ACHIEVEMENTS 🏆"],
        reactions: ["The work people put in deserves to be noticed. 🥹", "Celebrating someone's wins can mean more than you know. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your daily habits or your weekly goals?",
        options: ["DAILY HABITS 🔄", "WEEKLY GOALS 📅"],
        reactions: ["Small habits are about to become the foundation of your success. 😎", "Your week finally has a clear purpose. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online creative course or every online professional course?",
        options: ["CREATIVE COURSES 🎨", "PROFESSIONAL COURSES 💼"],
        reactions: ["Your imagination is about to become a serious advantage. 😎", "Your career skills are getting a lifetime upgrade. 😂"]
    },
    {
        question: "Would you rather always know when to take a chance on a new idea or when to improve an existing idea?",
        options: ["TRY A NEW IDEA 💡", "IMPROVE AN EXISTING IDEA 🔧"],
        reactions: ["Innovation starts when someone is willing to try. 🔥", "Sometimes the best idea just needs a little more work. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh fish or free fresh prawns?",
        options: ["FREE FISH 🐟", "FREE PRAWNS 🦐"],
        reactions: ["Your seafood meals are officially sorted. 😎", "Your favourite seafood dishes are now permanently funded. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business leadership course or every online team building course?",
        options: ["BUSINESS LEADERSHIP 👑", "TEAM BUILDING 🤝"],
        reactions: ["Your leadership skills are getting a serious upgrade. 😎", "Your ability to bring people together is becoming your superpower. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel less stressed or more supported?",
        options: ["HELP REDUCE STRESS 🧘", "MAKE THEM FEEL SUPPORTED ❤️"],
        reactions: ["Helping someone breathe easier is a beautiful gift. 🥹", "Knowing someone has your back can change everything. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who handles your professional emails or your personal messages?",
        options: ["PROFESSIONAL EMAILS 📧", "PERSONAL MESSAGES 💬"],
        reactions: ["Your inbox is finally getting the attention it deserves. 😎", "Your personal conversations are about to become much easier to manage. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online financial literacy course or every online business literacy course?",
        options: ["FINANCIAL LITERACY 💰", "BUSINESS LITERACY 📈"],
        reactions: ["Your money decisions are getting a serious knowledge boost. 😎", "Your understanding of business is about to become much stronger. 😂"]
    },
    {
        question: "Would you rather always know when to be confident or when to be humble?",
        options: ["BE CONFIDENT 😎", "BE HUMBLE ❤️"],
        reactions: ["You know what you bring to the table. Own it. 🔥", "Staying grounded is a strength, not a weakness. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh chicken or free fresh turkey?",
        options: ["FREE CHICKEN 🍗", "FREE TURKEY 🦃"],
        reactions: ["Your favourite chicken dishes are sorted forever. 😎", "Every special meal is about to feel like a celebration. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online career planning resource or every online business planning resource?",
        options: ["CAREER PLANNING 💼", "BUSINESS PLANNING 🚀"],
        reactions: ["Your professional future is finally getting a clear roadmap. 😎", "Your business ideas are about to become much more structured. 😂"]
    },
    {
        question: "Would you rather always know how to turn a difficult experience into personal growth or a difficult conversation into a stronger relationship?",
        options: ["GROW FROM THE EXPERIENCE 🌱", "STRENGTHEN THE RELATIONSHIP ❤️"],
        reactions: ["Every challenge can teach you something worth keeping. 🥹", "Honest conversations can bring people closer. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who manages your travel budget or your daily spending budget?",
        options: ["TRAVEL BUDGET ✈️", "DAILY SPENDING 💳"],
        reactions: ["Your next adventure is getting a proper financial plan. 😎", "Your everyday money is finally getting some discipline. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online customer experience course or every online customer retention course?",
        options: ["CUSTOMER EXPERIENCE 🤝", "CUSTOMER RETENTION ❤️"],
        reactions: ["Every customer interaction is about to become memorable. 😎", "Your customers are going to have a reason to stay. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone to take responsibility or to forgive themselves?",
        options: ["ENCOURAGE RESPONSIBILITY 💪", "ENCOURAGE SELF-FORGIVENESS ❤️"],
        reactions: ["Taking ownership is where meaningful change begins. 😎", "People deserve the chance to learn and move forward. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh apples or free fresh bananas?",
        options: ["FREE APPLES 🍎", "FREE BANANAS 🍌"],
        reactions: ["Your healthy snack routine is sorted forever. 😎", "Your smoothies and breakfast are permanently sponsored. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business strategy webinar or every online marketing strategy webinar?",
        options: ["BUSINESS STRATEGY WEBINARS 📊", "MARKETING STRATEGY WEBINARS 📣"],
        reactions: ["Your next business move is getting expert insight. 😎", "Your campaigns are about to become much more intentional. 😂"]
    },
    {
        question: "Would you rather always know when to give someone a second chance or when to give yourself one?",
        options: ["GIVE THEM ANOTHER CHANCE ❤️", "GIVE MYSELF ANOTHER CHANCE 🥹"],
        reactions: ["People can grow, but trust still needs to be rebuilt. ❤️", "You deserve the opportunity to start again too. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who helps you plan your savings or your investments?",
        options: ["PLAN MY SAVINGS 🏦", "PLAN MY INVESTMENTS 📈"],
        reactions: ["Your financial safety net is getting stronger. 😎", "Your long-term money goals are getting a clearer strategy. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online communication webinar or every online leadership webinar?",
        options: ["COMMUNICATION WEBINARS 💬", "LEADERSHIP WEBINARS 👑"],
        reactions: ["Your ability to connect with people is getting a serious upgrade. 😎", "Your leadership skills are about to become much stronger. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel included in a group or respected in a disagreement?",
        options: ["INCLUDE THEM 🤗", "RESPECT THEM IN DISAGREEMENT 🤝"],
        reactions: ["Nobody should feel like they don't belong. ❤️", "You can disagree without making someone feel small. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh grapes or free fresh blueberries?",
        options: ["FREE GRAPES 🍇", "FREE BLUEBERRIES 🫐"],
        reactions: ["Your fruit bowl is about to become endless. 😂", "Your breakfast bowls are getting a premium upgrade. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online time management resource or every online goal setting resource?",
        options: ["TIME MANAGEMENT ⏰", "GOAL SETTING 🎯"],
        reactions: ["Your day is finally getting the structure it deserves. 😎", "Your ambitions are about to become much more actionable. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult person feel heard or a difficult situation feel under control?",
        options: ["MAKE THEM FEEL HEARD 👂", "TAKE CONTROL OF THE SITUATION 🧩"],
        reactions: ["Listening can calm things that arguments only make worse. ❤️", "You're bringing order into the middle of chaos. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily work schedule or your monthly work goals?",
        options: ["DAILY WORK SCHEDULE 📅", "MONTHLY WORK GOALS 🎯"],
        reactions: ["Your workday is finally getting a proper structure. 😎", "Your bigger targets are getting the attention they deserve. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online entrepreneurship resource or every online financial literacy resource?",
        options: ["ENTREPRENEURSHIP RESOURCES 🚀", "FINANCIAL LITERACY RESOURCES 💰"],
        reactions: ["Your business ideas are getting all the support they need. 😎", "Your understanding of money is about to become much stronger. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel confident in public or comfortable in private?",
        options: ["CONFIDENT IN PUBLIC 🎤", "COMFORTABLE IN PRIVATE ❤️"],
        reactions: ["You're helping someone own their space without fear. 😎", "The best connections often grow in quiet moments. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh rice or free fresh potatoes?",
        options: ["FREE RICE 🍚", "FREE POTATOES 🥔"],
        reactions: ["Your meals are officially sorted for life. 😎", "Fries, mash and roast potatoes whenever you want. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online project management course or every online team management course?",
        options: ["PROJECT MANAGEMENT 📋", "TEAM MANAGEMENT 🤝"],
        reactions: ["Your projects are about to become much easier to deliver. 😎", "Your team is getting a leader who knows how to bring people together. 😂"]
    },
    {
        question: "Would you rather always know when to challenge someone's thinking or when to support their decision?",
        options: ["CHALLENGE THEIR THINKING 🧠", "SUPPORT THEIR DECISION ❤️"],
        reactions: ["A thoughtful challenge can help someone see a better path. 😎", "Sometimes people need someone who trusts their judgement. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your professional growth or your personal growth?",
        options: ["PROFESSIONAL GROWTH 💼", "PERSONAL GROWTH 🌱"],
        reactions: ["Your career journey is getting a serious advantage. 😎", "Becoming a better person is a goal worth investing in. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online business communication course or every online marketing communication course?",
        options: ["BUSINESS COMMUNICATION 💬", "MARKETING COMMUNICATION 📣"],
        reactions: ["Your professional conversations are about to become much clearer. 😎", "Your brand messages are getting a serious upgrade. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel hopeful after a setback or confident before a challenge?",
        options: ["GIVE HOPE AFTER A SETBACK 🌈", "BUILD CONFIDENCE BEFORE A CHALLENGE 🔥"],
        reactions: ["A setback doesn't have to be the end of the story. ❤️", "A little belief can help someone face a big challenge. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh carrots or free fresh tomatoes?",
        options: ["FREE CARROTS 🥕", "FREE TOMATOES 🍅"],
        reactions: ["Your crunchy snacks are sorted forever. 😎", "Your stews and sauces will never run out of tomatoes. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business development course or every online career development course?",
        options: ["BUSINESS DEVELOPMENT 🚀", "CAREER DEVELOPMENT 💼"],
        reactions: ["Your next business move is getting a serious boost. 😎", "Your professional future is getting all the attention it deserves. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel appreciated at work or valued at home?",
        options: ["APPRECIATED AT WORK 💼", "VALUED AT HOME ❤️"],
        reactions: ["Recognition can make a workplace feel completely different. 😎", "The people at home deserve to know how much they matter. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily priorities or your long-term priorities?",
        options: ["DAILY PRIORITIES 📋", "LONG-TERM PRIORITIES 🧭"],
        reactions: ["Your everyday focus is about to become much stronger. 😎", "Your future plans are getting a serious strategy. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing analytics resource or every online business analytics resource?",
        options: ["MARKETING ANALYTICS 📣", "BUSINESS ANALYTICS 📊"],
        reactions: ["Your marketing decisions are about to become much smarter. 😎", "Your business performance is finally getting the attention it deserves. 😂"]
    },
    {
        question: "Would you rather always know when to encourage someone to speak up or when to speak up for them?",
        options: ["ENCOURAGE THEM TO SPEAK 🗣️", "SPEAK UP FOR THEM ❤️"],
        reactions: ["Helping someone find their voice is a powerful thing. 🥹", "Sometimes being an ally means using your own voice. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh onions or free fresh garlic?",
        options: ["FREE ONIONS 🧅", "FREE GARLIC 🧄"],
        reactions: ["Your kitchen's essential ingredient is sorted forever. 😂", "Every meal is about to have serious flavour. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online business leadership resource or every online professional leadership resource?",
        options: ["BUSINESS LEADERSHIP 👑", "PROFESSIONAL LEADERSHIP 💼"],
        reactions: ["Your entrepreneurial leadership skills are getting stronger. 😎", "Your ability to lead in the workplace is getting a serious boost. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel less alone or more understood?",
        options: ["HELP THEM FEEL LESS ALONE ❤️", "HELP THEM FEEL UNDERSTOOD 🥹"],
        reactions: ["Showing up for someone can mean more than you realise. ❤️", "Being understood can make even the hardest day feel lighter. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who manages your monthly spending or your annual savings goals?",
        options: ["MONTHLY SPENDING 💳", "ANNUAL SAVINGS 🏦"],
        reactions: ["Your everyday expenses are finally getting organised. 😎", "Your long-term financial goals are getting a proper plan. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business planning resource or every online financial planning resource?",
        options: ["BUSINESS PLANNING 📊", "FINANCIAL PLANNING 💰"],
        reactions: ["Your next big idea is getting the structure it deserves. 😎", "Your money is finally getting a roadmap. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult conversation more honest or more compassionate?",
        options: ["MORE HONEST 🗣️", "MORE COMPASSIONATE ❤️"],
        reactions: ["Truth can clear the air when it's delivered with care. 😎", "Compassion can make even hard conversations feel safer. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh watermelon or free fresh oranges?",
        options: ["FREE WATERMELON 🍉", "FREE ORANGES 🍊"],
        reactions: ["Every sunny afternoon is now a watermelon celebration. 😂", "Fresh juice for life. Your mornings are sorted. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online entrepreneurship course or every online professional development course?",
        options: ["ENTREPRENEURSHIP COURSES 🚀", "PROFESSIONAL DEVELOPMENT 💼"],
        reactions: ["Your business dreams are getting all the knowledge they need. 😎", "Your career skills are about to become much more competitive. 😂"]
    },
    {
        question: "Would you rather always know when to make a difficult choice or when to ask someone for guidance?",
        options: ["MAKE THE CHOICE 🎯", "ASK FOR GUIDANCE 🤝"],
        reactions: ["You trust yourself enough to make the call. 😎", "Wisdom sometimes starts with admitting you need another perspective. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your professional relationships or your personal relationships?",
        options: ["PROFESSIONAL RELATIONSHIPS 🤝", "PERSONAL RELATIONSHIPS ❤️"],
        reactions: ["Your work connections are about to become much stronger. 😎", "The people closest to you are getting the attention they deserve. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing tool or every online productivity tool?",
        options: ["MARKETING TOOLS 📣", "PRODUCTIVITY TOOLS ⚡"],
        reactions: ["Your next campaign is getting a serious creative advantage. 😎", "Your daily workflow is about to become ridiculously efficient. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone to start again or help them finish strong?",
        options: ["HELP THEM START AGAIN 🌱", "HELP THEM FINISH STRONG 🏁"],
        reactions: ["A fresh start can be the beginning of something great. ❤️", "Finishing strong is a beautiful way to honour the effort. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh mangoes or free fresh strawberries?",
        options: ["FREE MANGOES 🥭", "FREE STRAWBERRIES 🍓"],
        reactions: ["Mango season has officially become a permanent holiday. 😂", "Your desserts are getting a lifetime luxury upgrade. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online customer service course or every online communication course?",
        options: ["CUSTOMER SERVICE COURSES 🤝", "COMMUNICATION COURSES 💬"],
        reactions: ["Your ability to handle people is about to become exceptional. 😎", "Your conversations are getting clearer, stronger and more effective. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel confident in a new role or comfortable in a new environment?",
        options: ["CONFIDENT IN A NEW ROLE 💼", "COMFORTABLE IN A NEW PLACE 🏡"],
        reactions: ["You're helping someone believe they belong in that position. ❤️", "A welcoming environment can make all the difference. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who helps you organise your finances or your daily routine?",
        options: ["ORGANISE MY FINANCES 💰", "ORGANISE MY ROUTINE 📅"],
        reactions: ["Your money is finally getting a proper structure. 😎", "Your everyday life is about to become much smoother. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business course or every online marketing course?",
        options: ["BUSINESS COURSES 🚀", "MARKETING COURSES 📣"],
        reactions: ["Your business knowledge is about to become seriously impressive. 😎", "Your next campaign is getting all the strategy it needs. 😂"]
    },
    {
        question: "Would you rather always know when to take a break or when to keep going?",
        options: ["TAKE A BREAK 🧘", "KEEP GOING 🔥"],
        reactions: ["Rest is part of progress. Your future self agrees. ❤️", "Your determination is about to carry you through the finish line. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh pineapple or free fresh watermelon?",
        options: ["FREE PINEAPPLE 🍍", "FREE WATERMELON 🍉"],
        reactions: ["Your tropical fruit cravings are permanently funded. 😂", "Your summer snack supply is officially unlimited. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online leadership course or every online communication course?",
        options: ["LEADERSHIP COURSES 👑", "COMMUNICATION COURSES 💬"],
        reactions: ["Your ability to guide and inspire people is getting stronger. 😎", "Your words are about to connect with people on a whole new level. ❤️"]
    },
    {
        question: "Would you rather always know how to make a good impression on a new client or a new friend?",
        options: ["IMPRESS A NEW CLIENT 🤝", "IMPRESS A NEW FRIEND 🫂"],
        reactions: ["Your professional reputation is getting a strong start. 😎", "Your social circle is about to welcome someone unforgettable. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who helps you build better work habits or better personal habits?",
        options: ["BETTER WORK HABITS 💼", "BETTER PERSONAL HABITS 🌱"],
        reactions: ["Your professional routine is getting a serious upgrade. 😎", "Your everyday life is about to become healthier and more intentional. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online financial planning course or every online business strategy course?",
        options: ["FINANCIAL PLANNING 💰", "BUSINESS STRATEGY 📊"],
        reactions: ["Your money decisions are about to become much smarter. 😎", "Your next business move is getting a serious roadmap. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone who is afraid to fail or someone who is afraid to succeed?",
        options: ["ENCOURAGE THEM TO FACE FAILURE 💪", "ENCOURAGE THEM TO EMBRACE SUCCESS 🏆"],
        reactions: ["Failure is part of growth. Remind them they can survive it. ❤️", "Sometimes success is scary because it asks us to become more. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh apples or free fresh grapes?",
        options: ["FREE APPLES 🍎", "FREE GRAPES 🍇"],
        reactions: ["Your fruit bowl is permanently stocked with a classic. 😎", "Your snack supply is about to become endless. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online career resource or every online leadership resource?",
        options: ["CAREER RESOURCES 💼", "LEADERSHIP RESOURCES 👑"],
        reactions: ["Your next professional opportunity is getting closer. 😎", "Your ability to lead people well is about to grow. 😂"]
    },
    {
        question: "Would you rather always know when to take responsibility for a mistake or when to let someone else learn from theirs?",
        options: ["OWN MY MISTAKE 💪", "LET THEM LEARN 🧠"],
        reactions: ["Accountability is where real maturity begins. ❤️", "Sometimes people need the space to learn their own lessons. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your business goals or your personal goals?",
        options: ["BUSINESS GOALS 📈", "PERSONAL GOALS ❤️"],
        reactions: ["Your professional ambitions are getting a clear direction. 😎", "Your personal dreams deserve just as much attention. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online design course or every online marketing course?",
        options: ["DESIGN COURSES 🎨", "MARKETING COURSES 📣"],
        reactions: ["Your creative skills are about to become seriously impressive. 😎", "Your next campaign is getting a lifetime knowledge boost. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel respected during disagreement or supported during difficulty?",
        options: ["RESPECT DURING DISAGREEMENT 🤝", "SUPPORT DURING DIFFICULTY ❤️"],
        reactions: ["You can disagree without disrespecting someone. That's maturity. 😎", "Being there when life gets hard is what real support looks like. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh peaches or free fresh pears?",
        options: ["FREE PEACHES 🍑", "FREE PEARS 🍐"],
        reactions: ["Your summer fruit supply is officially sorted. 😎", "Your snack bowl is about to become a little more elegant. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business development resource or every online marketing development resource?",
        options: ["BUSINESS DEVELOPMENT 🚀", "MARKETING DEVELOPMENT 📣"],
        reactions: ["Your business ideas are getting the support they need to grow. 😎", "Your marketing skills are about to become much sharper. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult conversation shorter or a difficult decision clearer?",
        options: ["SHORTER CONVERSATIONS 🗣️", "CLEARER DECISIONS 🧠"],
        reactions: ["No more endless discussions that go nowhere. 😂", "Clarity is about to replace all that uncertainty. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your weekly spending or your monthly investments?",
        options: ["WEEKLY SPENDING 💳", "MONTHLY INVESTMENTS 📈"],
        reactions: ["Your everyday spending is finally getting some structure. 😎", "Your long-term financial plans are getting proper attention. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online personal development podcast or every online business podcast?",
        options: ["PERSONAL DEVELOPMENT PODCASTS 🌱", "BUSINESS PODCASTS 🚀"],
        reactions: ["Your mindset is about to get a serious upgrade. 😎", "Your next big business idea might be one episode away. 😂"]
    },
    {
        question: "Would you rather always know when to be kind or when to be firm?",
        options: ["BE KIND ❤️", "BE FIRM 🛡️"],
        reactions: ["Kindness is powerful, even when nobody is watching. 🥹", "Boundaries are necessary. Stand your ground when it matters. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh lemons or free fresh oranges?",
        options: ["FREE LEMONS 🍋", "FREE ORANGES 🍊"],
        reactions: ["Your recipes and drinks are getting a permanent citrus upgrade. 😎", "Fresh orange juice is now a daily luxury. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business networking course or every online career networking course?",
        options: ["BUSINESS NETWORKING COURSES 🤝", "CAREER NETWORKING COURSES 💼"],
        reactions: ["Your next business connection could change everything. 😎", "Your professional network is about to become much stronger. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult task feel achievable or a difficult goal feel realistic?",
        options: ["MAKE TASKS ACHIEVABLE ⚡", "MAKE GOALS REALISTIC 🎯"],
        reactions: ["Big tasks become easier when you break them down. 😎", "Your ambitions are getting a plan that can actually work. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your professional image or your personal image?",
        options: ["PROFESSIONAL IMAGE 💼", "PERSONAL IMAGE ✨"],
        reactions: ["Your work reputation is about to become very polished. 😎", "Your personal style and presence are getting a serious upgrade. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online sales resource or every online marketing resource?",
        options: ["SALES RESOURCES 📈", "MARKETING RESOURCES 📣"],
        reactions: ["Your ability to close a deal is about to improve. 😎", "Your campaigns are about to become much more creative. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone after a mistake or before a big decision?",
        options: ["ENCOURAGE AFTER A MISTAKE ❤️", "ENCOURAGE BEFORE A DECISION 🔥"],
        reactions: ["One mistake doesn't define someone's future. 🥹", "A little encouragement can help someone make a brave choice. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh strawberries or free fresh raspberries?",
        options: ["FREE STRAWBERRIES 🍓", "FREE RASPBERRIES 🫐"],
        reactions: ["Your desserts are getting a lifetime upgrade. 😎", "Your breakfast bowls are about to become fancy. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online leadership resource or every online management resource?",
        options: ["LEADERSHIP RESOURCES 👑", "MANAGEMENT RESOURCES 📋"],
        reactions: ["Your ability to inspire people is getting stronger. 😎", "Your ability to organise people and work is getting a serious boost. 😂"]
    },
    {
        question: "Would you rather always know when to take a calculated risk or when to avoid unnecessary risk?",
        options: ["TAKE CALCULATED RISKS 🎲", "AVOID UNNECESSARY RISKS 🛡️"],
        reactions: ["You know that growth sometimes requires courage. 😎", "Protecting what matters is just as important as chasing more. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who helps you organise your finances or your business operations?",
        options: ["ORGANISE FINANCES 💰", "ORGANISE BUSINESS OPERATIONS 📊"],
        reactions: ["Your financial life is finally getting some order. 😎", "Your business is about to run much more smoothly. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business communication resource or every online leadership resource?",
        options: ["BUSINESS COMMUNICATION 💬", "LEADERSHIP RESOURCES 👑"],
        reactions: ["Your professional conversations are getting sharper. 😎", "Your leadership journey is about to become much more intentional. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel hopeful during uncertainty or confident during change?",
        options: ["GIVE HOPE 🌈", "BUILD CONFIDENCE 🔥"],
        reactions: ["Even when things are unclear, hope gives people a reason to keep going. ❤️", "Change is easier when someone believes they can handle it. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh blueberries or free fresh blackberries?",
        options: ["FREE BLUEBERRIES 🫐", "FREE BLACKBERRIES 🫐"],
        reactions: ["Your breakfast bowl is about to become a luxury experience. 😎", "Your snacks and desserts are getting a berry good upgrade. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online project management resource or every online productivity resource?",
        options: ["PROJECT MANAGEMENT 📋", "PRODUCTIVITY RESOURCES ⚡"],
        reactions: ["Your projects are finally getting proper structure. 😎", "Your everyday work is about to become much more efficient. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult relationship stronger or a difficult team more effective?",
        options: ["STRENGTHEN RELATIONSHIPS ❤️", "IMPROVE TEAMWORK 🤝"],
        reactions: ["Strong relationships are built through honest effort. 🥹", "A good team can turn difficult goals into achievable ones. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who handles your daily errands or your weekly errands?",
        options: ["DAILY ERRANDS 🛒", "WEEKLY ERRANDS 📅"],
        reactions: ["Your everyday responsibilities are finally off your plate. 😎", "Your weekends are getting a lot more free time. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business finance resource or every online personal finance resource?",
        options: ["BUSINESS FINANCE 📊", "PERSONAL FINANCE 💰"],
        reactions: ["Your business numbers are about to become much clearer. 😎", "Your personal money decisions are getting a serious upgrade. 😂"]
    },
    {
        question: "Would you rather always know when to give someone advice or when to give them encouragement?",
        options: ["GIVE ADVICE 🧠", "GIVE ENCOURAGEMENT ❤️"],
        reactions: ["Sometimes the right guidance can change someone's direction. 😎", "Sometimes people don't need a solution. They need someone who believes in them. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh sweetcorn or free fresh peas?",
        options: ["FREE SWEETCORN 🌽", "FREE PEAS 🫛"],
        reactions: ["Your favourite corn dishes are officially covered. 😂", "Your meals are about to get a permanent green upgrade. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing course or every online communication course?",
        options: ["MARKETING COURSES 📣", "COMMUNICATION COURSES 💬"],
        reactions: ["Your next campaign is getting some serious strategic attention. 😎", "Your ability to connect with people is becoming exceptional. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel respected during a disagreement or supported during a difficult time?",
        options: ["RESPECT DURING DISAGREEMENT 🤝", "SUPPORT DURING DIFFICULT TIMES ❤️"],
        reactions: ["You can disagree without making someone feel disrespected. 😎", "Showing up during the hard times is what matters most. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who manages your personal goals or your professional goals?",
        options: ["PERSONAL GOALS ❤️", "PROFESSIONAL GOALS 💼"],
        reactions: ["Your personal dreams are finally getting a proper plan. 😎", "Your career ambitions are about to get a serious roadmap. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business course or every online leadership webinar?",
        options: ["BUSINESS COURSES 🚀", "LEADERSHIP WEBINARS 👑"],
        reactions: ["Your business knowledge is getting a serious lifetime boost. 😎", "Your ability to lead and inspire is about to grow. 😂"]
    },
    {
        question: "Would you rather always know when to be patient with yourself or when to challenge yourself?",
        options: ["BE PATIENT WITH MYSELF ❤️", "CHALLENGE MYSELF 🔥"],
        reactions: ["You don't have to have everything figured out today. 🥹", "Growth starts when you decide to push beyond what's familiar. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh oranges or free fresh strawberries?",
        options: ["FREE ORANGES 🍊", "FREE STRAWBERRIES 🍓"],
        reactions: ["Your mornings are officially sponsored by fresh juice. 😎", "Your desserts and snacks are about to become legendary. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online career course or every online business networking event?",
        options: ["CAREER COURSES 💼", "BUSINESS NETWORKING EVENTS 🤝"],
        reactions: ["Your professional skills are getting a serious upgrade. 😎", "Your next big connection could be waiting in the room. 😂"]
    },
    {
        question: "Would you rather always know how to turn a difficult conversation into a positive outcome or a difficult situation into a learning experience?",
        options: ["POSITIVE CONVERSATION OUTCOME ❤️", "LEARN FROM THE SITUATION 🧠"],
        reactions: ["The right words can change the direction of a conversation. 🥹", "Every difficult moment can teach you something worth keeping. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who helps you plan your daily meals or your weekly grocery shopping?",
        options: ["DAILY MEAL PLANNING 🍽️", "WEEKLY GROCERY SHOPPING 🛒"],
        reactions: ["No more staring into the fridge asking what to eat. 😂", "Your shopping list is finally getting professional attention. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online entrepreneurship course or every online marketing webinar?",
        options: ["ENTREPRENEURSHIP COURSES 🚀", "MARKETING WEBINARS 📣"],
        reactions: ["Your business ideas are getting the knowledge they need to grow. 😎", "Your campaigns are about to become much more strategic. 😂"]
    },
    {
        question: "Would you rather always know when to take the lead in a difficult situation or when to support someone else's leadership?",
        options: ["TAKE THE LEAD 👑", "SUPPORT THEIR LEADERSHIP 🤝"],
        reactions: ["You're ready to step up when the moment calls for it. 😎", "Good leaders know how to support other leaders too. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh mangoes or free fresh pineapples?",
        options: ["FREE MANGOES 🥭", "FREE PINEAPPLES 🍍"],
        reactions: ["Your favourite fruit is now available every day. 😂", "Tropical snacks are officially part of your lifestyle. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online business management course or every online communication course?",
        options: ["BUSINESS MANAGEMENT 📊", "COMMUNICATION COURSES 💬"],
        reactions: ["Your business operations are getting a serious upgrade. 😎", "Your conversations are about to become clearer and more effective. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel appreciated for their time or respected for their opinion?",
        options: ["APPRECIATE THEIR TIME ⏰", "RESPECT THEIR OPINION 🤝"],
        reactions: ["Time is valuable. Showing people you respect theirs matters. ❤️", "You can disagree with someone and still respect their perspective. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your household budget or your personal savings plan?",
        options: ["HOUSEHOLD BUDGET 🧾", "PERSONAL SAVINGS 🏦"],
        reactions: ["Your monthly household spending is finally under control. 😎", "Your future goals are getting a serious financial boost. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business strategy course or every online leadership course?",
        options: ["BUSINESS STRATEGY 📊", "LEADERSHIP COURSES 👑"],
        reactions: ["Your next business decision is getting a serious advantage. 😎", "Your leadership skills are about to become much stronger. 😂"]
    },
    {
        question: "Would you rather always know how to encourage someone who has lost confidence or someone who has lost direction?",
        options: ["RESTORE THEIR CONFIDENCE ❤️", "HELP THEM FIND DIRECTION 🧭"],
        reactions: ["Sometimes people need reminding of what they're capable of. 🥹", "Helping someone find their next step can change everything. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh pears or free fresh apples?",
        options: ["FREE PEARS 🍐", "FREE APPLES 🍎"],
        reactions: ["Your snack bowl is getting a lifetime supply of variety. 😂", "A classic healthy snack whenever you want. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online personal finance course or every online business management course?",
        options: ["PERSONAL FINANCE 💰", "BUSINESS MANAGEMENT 📊"],
        reactions: ["Your money decisions are getting a serious knowledge upgrade. 😎", "Your ability to run things efficiently is about to improve. 😂"]
    },
    {
        question: "Would you rather always know when to speak honestly with someone or when to give them time to process?",
        options: ["SPEAK HONESTLY 🗣️", "GIVE THEM TIME ❤️"],
        reactions: ["Honesty can be uncomfortable, but it builds trust. 😎", "Sometimes people need a moment before they're ready to hear you. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your daily priorities or your weekly responsibilities?",
        options: ["DAILY PRIORITIES 📋", "WEEKLY RESPONSIBILITIES 📅"],
        reactions: ["Your everyday focus is finally getting some direction. 😎", "Your week is about to become much easier to manage. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business resource or every online financial resource?",
        options: ["BUSINESS RESOURCES 🚀", "FINANCIAL RESOURCES 💰"],
        reactions: ["Your business journey is getting a lifetime knowledge boost. 😎", "Your financial future is about to become much clearer. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel welcome in a new group or confident in a new role?",
        options: ["WELCOME THEM INTO THE GROUP 🤗", "BUILD CONFIDENCE IN THEIR ROLE 💼"],
        reactions: ["You make sure nobody feels like an outsider. ❤️", "You're helping someone realise they belong where they are. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh chicken or free fresh fish?",
        options: ["FREE CHICKEN 🍗", "FREE FISH 🐟"],
        reactions: ["Your favourite chicken dishes are sorted for life. 😎", "Your seafood meals are officially sponsored forever. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online leadership course or every online business course?",
        options: ["LEADERSHIP COURSES 👑", "BUSINESS COURSES 🚀"],
        reactions: ["Your ability to guide people is getting a serious upgrade. 😎", "Your entrepreneurial knowledge is about to become unstoppable. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult day more manageable or a difficult goal more achievable?",
        options: ["MAKE THE DAY EASIER 🧘", "MAKE THE GOAL ACHIEVABLE 🎯"],
        reactions: ["One step at a time. You don't have to solve everything today. ❤️", "Big goals become possible when you find the next small step. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily spending or your weekly savings?",
        options: ["DAILY SPENDING 💳", "WEEKLY SAVINGS 🏦"],
        reactions: ["Your little expenses are finally getting some attention. 😂", "Your savings are about to grow with consistency. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing course or every online business leadership course?",
        options: ["MARKETING COURSES 📣", "BUSINESS LEADERSHIP 👑"],
        reactions: ["Your next campaign is getting all the knowledge it needs. 😎", "Your ability to lead a business is getting a serious boost. 😂"]
    },
    {
        question: "Would you rather always know when to give someone a compliment or when to give someone constructive feedback?",
        options: ["GIVE A COMPLIMENT ❤️", "GIVE CONSTRUCTIVE FEEDBACK 🗣️"],
        reactions: ["A genuine compliment can make someone's whole day. 🥹", "Good feedback helps people improve without feeling attacked. 😎"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh grapes or free fresh cherries?",
        options: ["FREE GRAPES 🍇", "FREE CHERRIES 🍒"],
        reactions: ["Your fruit supply is about to become endless. 😂", "Your snacks are getting a premium upgrade. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online productivity course or every online career course?",
        options: ["PRODUCTIVITY COURSES ⚡", "CAREER COURSES 💼"],
        reactions: ["Your ability to get things done is about to become elite. 😎", "Your professional journey is getting a serious knowledge boost. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel confident about their future or proud of their past?",
        options: ["CONFIDENT ABOUT THE FUTURE 🌈", "PROUD OF THE PAST 🥹"],
        reactions: ["You can help someone see the possibilities ahead. ❤️", "Sometimes people need reminding of how far they've already come. 🥹"]
    },
    {
        question: "Would you rather have a personal assistant who manages your work calendar or your personal calendar?",
        options: ["WORK CALENDAR 💼", "PERSONAL CALENDAR ❤️"],
        reactions: ["Your meetings and deadlines are finally under control. 😎", "Your life outside work is getting the space it deserves. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business planning tool or every online productivity course?",
        options: ["BUSINESS PLANNING TOOLS 📊", "PRODUCTIVITY COURSES ⚡"],
        reactions: ["Your next business idea is getting a proper roadmap. 😎", "Your ability to make the most of every day is about to improve. 😂"]
    },
    {
        question: "Would you rather always know how to make a good decision with limited information or wait until you have all the information?",
        options: ["DECIDE WITH WHAT I HAVE 🎯", "WAIT FOR ALL THE INFORMATION 🔎"],
        reactions: ["You trust your judgement and know when to move. 😎", "You'd rather be thorough than rush into a mistake. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh sweetcorn or free fresh peas?",
        options: ["FREE SWEETCORN 🌽", "FREE PEAS 🫛"],
        reactions: ["Your favourite corn dishes are officially covered. 😎", "Your meals are getting a lifetime supply of green goodness. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online leadership webinar or every online business strategy webinar?",
        options: ["LEADERSHIP WEBINARS 👑", "BUSINESS STRATEGY WEBINARS 📊"],
        reactions: ["Your leadership knowledge is about to become seriously impressive. 😎", "Your next business move is getting expert insight. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel less afraid or more prepared?",
        options: ["HELP THEM FEEL LESS AFRAID ❤️", "HELP THEM FEEL MORE PREPARED 📝"],
        reactions: ["Reassurance can help someone face what feels impossible. 🥹", "Preparation gives people the confidence to handle what's coming. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who handles your professional networking or your personal networking?",
        options: ["PROFESSIONAL NETWORKING 💼", "PERSONAL NETWORKING 🫂"],
        reactions: ["Your career connections are about to become much stronger. 😎", "Your circle is getting a few meaningful new connections. ❤️"]
    },
    {
        question: "Would you rather have unlimited free access to every online business finance course or every online marketing course?",
        options: ["BUSINESS FINANCE 💰", "MARKETING COURSES 📣"],
        reactions: ["Your business numbers are about to become much easier to understand. 😎", "Your campaigns are getting a serious creative upgrade. 😂"]
    },
    {
        question: "Would you rather always know how to make a good impression during a job interview or a business pitch?",
        options: ["JOB INTERVIEW 💼", "BUSINESS PITCH 🚀"],
        reactions: ["Your next interviewer is about to remember you. 😎", "Your idea is getting the confident presentation it deserves. 😂"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh oranges or free fresh lemons?",
        options: ["FREE ORANGES 🍊", "FREE LEMONS 🍋"],
        reactions: ["Fresh juice every day. That's a beautiful life. 😎", "Your drinks and meals are getting a citrus-powered upgrade. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online career development webinar or every online business development webinar?",
        options: ["CAREER DEVELOPMENT WEBINARS 💼", "BUSINESS DEVELOPMENT WEBINARS 🚀"],
        reactions: ["Your professional growth is getting a serious head start. 😎", "Your business journey is getting expert guidance. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel included in a conversation or respected in a disagreement?",
        options: ["INCLUDE THEM IN THE CONVERSATION 🤗", "RESPECT THEM IN A DISAGREEMENT 🤝"],
        reactions: ["Everyone deserves a chance to be part of the conversation. ❤️", "Respect doesn't disappear just because opinions differ. 😎"]
    },
    {
        question: "Would you rather have a personal assistant who manages your home maintenance or your home finances?",
        options: ["HOME MAINTENANCE 🔧", "HOME FINANCES 🧾"],
        reactions: ["Your home repairs are finally getting proper attention. 😎", "Your household budget is about to become much healthier. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online personal development course or every online leadership course?",
        options: ["PERSONAL DEVELOPMENT 🌱", "LEADERSHIP COURSES 👑"],
        reactions: ["Your growth journey is getting a lifetime advantage. ❤️", "Your ability to inspire and guide people is getting stronger. 😎"]
    },
    {
        question: "Would you rather always know when to encourage someone to take a break or to keep going?",
        options: ["ENCOURAGE THEM TO REST 🧘", "ENCOURAGE THEM TO CONTINUE 🔥"],
        reactions: ["Rest is productive too. Sometimes it's exactly what people need. ❤️", "Your encouragement could help someone reach the finish line. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh strawberries or free fresh blueberries?",
        options: ["FREE STRAWBERRIES 🍓", "FREE BLUEBERRIES 🫐"],
        reactions: ["Your desserts are about to become a luxury experience. 😎", "Your breakfast bowls are getting a permanent upgrade. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business networking course or every online leadership course?",
        options: ["BUSINESS NETWORKING 🤝", "LEADERSHIP COURSES 👑"],
        reactions: ["Your next business connection could be one conversation away. 😎", "Your leadership skills are about to become much stronger. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult conversation more productive or a difficult decision more manageable?",
        options: ["PRODUCTIVE CONVERSATION 🗣️", "MANAGEABLE DECISION 🎯"],
        reactions: ["You can turn a tense conversation into actual progress. 😎", "You're finally breaking a big decision into manageable pieces. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who manages your work priorities or your personal priorities?",
        options: ["WORK PRIORITIES 💼", "PERSONAL PRIORITIES ❤️"],
        reactions: ["Your professional focus is getting a serious upgrade. 😎", "Your personal life is finally getting the attention it deserves. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online communication resource or every online career resource?",
        options: ["COMMUNICATION RESOURCES 💬", "CAREER RESOURCES 💼"],
        reactions: ["Your conversations are about to become much more effective. 😎", "Your next professional opportunity is getting closer. 😂"]
    },
    {
        question: "Would you rather always know how to help someone feel confident in a new challenge or comfortable with a new change?",
        options: ["CONFIDENT IN A CHALLENGE 🔥", "COMFORTABLE WITH CHANGE ❤️"],
        reactions: ["You're helping someone discover what they're capable of. 🥹", "Change becomes easier when someone feels supported. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh bananas or free fresh mangoes?",
        options: ["FREE BANANAS 🍌", "FREE MANGOES 🥭"],
        reactions: ["Your smoothies and snacks are sorted for eternity. 😎", "Mango season has officially become your permanent reality. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business management resource or every online financial management resource?",
        options: ["BUSINESS MANAGEMENT 📊", "FINANCIAL MANAGEMENT 💰"],
        reactions: ["Your business operations are about to become much more efficient. 😎", "Your money is finally getting a proper management plan. 😂"]
    },
    {
        question: "Would you rather always know when to trust your judgement or when to seek a second opinion?",
        options: ["TRUST MY JUDGEMENT 🧠", "GET A SECOND OPINION 🤝"],
        reactions: ["You've built enough experience to trust yourself. 😎", "Sometimes another perspective can save you from a blind spot. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who helps you manage your personal budget or your business budget?",
        options: ["PERSONAL BUDGET 💳", "BUSINESS BUDGET 📊"],
        reactions: ["Your everyday finances are getting some serious structure. 😎", "Your business spending is finally getting proper supervision. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online creative resource or every online entrepreneurship resource?",
        options: ["CREATIVE RESOURCES 🎨", "ENTREPRENEURSHIP RESOURCES 🚀"],
        reactions: ["Your imagination is about to have unlimited possibilities. 😎", "Your ideas are getting the knowledge and tools to become businesses. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel valued in a team or appreciated in a friendship?",
        options: ["VALUED IN A TEAM 🤝", "APPRECIATED IN A FRIENDSHIP ❤️"],
        reactions: ["People do their best when they know their contribution matters. 😎", "Good friends deserve to hear how much they mean to you. 🥹"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh pineapple juice or free fresh watermelon juice?",
        options: ["PINEAPPLE JUICE 🍍", "WATERMELON JUICE 🍉"],
        reactions: ["Tropical refreshment is officially unlimited. 😎", "Your hot-weather drink of choice is sorted for life. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online business strategy resource or every online marketing analytics resource?",
        options: ["BUSINESS STRATEGY 📊", "MARKETING ANALYTICS 📣"],
        reactions: ["Your next business move is getting a serious roadmap. 😎", "You'll finally know exactly what's working in your campaigns. 😂"]
    },
    {
        question: "Would you rather always know how to make a good impression when meeting someone new or when working with someone difficult?",
        options: ["MEETING SOMEONE NEW 🤝", "WORKING WITH SOMEONE DIFFICULT 🏢"],
        reactions: ["First impressions are about to become your speciality. 😎", "You can handle difficult personalities without losing your peace. 😂"]
    },
    {
        question: "Would you rather have a personal assistant who manages your daily spending or your long-term financial goals?",
        options: ["DAILY SPENDING 💳", "LONG-TERM FINANCIAL GOALS 📈"],
        reactions: ["Every purchase is finally getting some attention. 😎", "Your future financial plans are getting a clear direction. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online leadership development resource or every online business development resource?",
        options: ["LEADERSHIP DEVELOPMENT 👑", "BUSINESS DEVELOPMENT 🚀"],
        reactions: ["Your leadership potential is getting a lifetime boost. 😎", "Your next business opportunity is getting the support it needs. 😂"]
    },
    {
        question: "Would you rather always know how to make someone feel encouraged after failure or supported during uncertainty?",
        options: ["ENCOURAGE AFTER FAILURE ❤️", "SUPPORT DURING UNCERTAINTY 🛡️"],
        reactions: ["Failure is not the end. Help them see what comes next. 🥹", "Sometimes just knowing someone is there makes the unknown less scary. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh grapes or free fresh oranges?",
        options: ["FREE GRAPES 🍇", "FREE ORANGES 🍊"],
        reactions: ["Your snack supply is about to become endless. 😂", "Fresh juice every morning is now a permanent luxury. 😎"]
    },
    {
        question: "Would you rather have unlimited free access to every online productivity resource or every online business resource?",
        options: ["PRODUCTIVITY RESOURCES ⚡", "BUSINESS RESOURCES 🚀"],
        reactions: ["Your everyday workflow is about to become ridiculously smooth. 😎", "Your business journey is getting a serious knowledge advantage. 😂"]
    },
    {
        question: "Would you rather always know how to make a difficult decision more confident or a difficult conversation more respectful?",
        options: ["DECIDE WITH CONFIDENCE 🎯", "SPEAK WITH RESPECT 🤝"],
        reactions: ["You can trust yourself even when the choice is hard. 😎", "Respect can keep a difficult conversation from becoming a fight. ❤️"]
    },
    {
        question: "Would you rather have a personal assistant who helps you plan your professional future or your personal future?",
        options: ["PROFESSIONAL FUTURE 💼", "PERSONAL FUTURE ❤️"],
        reactions: ["Your career ambitions are getting a proper roadmap. 😎", "Your life outside work deserves a plan too. 🥹"]
    },
    {
        question: "Would you rather have unlimited free access to every online business course or every online personal finance course?",
        options: ["BUSINESS COURSES 🚀", "PERSONAL FINANCE COURSES 💰"],
        reactions: ["Your business knowledge is getting a lifetime upgrade. 😎", "Your relationship with money is about to become much healthier. 😂"]
    },
    {
        question: "Would you rather always know when to take a risk for growth or when to protect what you've built?",
        options: ["TAKE THE RISK 🚀", "PROTECT WHAT I'VE BUILT 🛡️"],
        reactions: ["Growth often starts just beyond your comfort zone. 🔥", "Protecting your progress is part of building something lasting. ❤️"]
    },
    {
        question: "Would you rather have a lifetime supply of free fresh apples or free fresh mangoes?",
        options: ["FREE APPLES 🍎", "FREE MANGOES 🥭"],
        reactions: ["A classic healthy snack whenever you want. 😎", "Mango season is now officially a permanent holiday. 😂"]
    },
    {
        question: "Would you rather have unlimited free access to every online marketing resource or every online leadership resource?",
        options: ["MARKETING RESOURCES 📣", "LEADERSHIP RESOURCES 👑"],
        reactions: ["Your next campaign is getting a serious strategic advantage. 😎", "Your ability to lead people is getting a lifetime upgrade. 😂"]
    }
];

function getDailyChallengeIndex() {
    const now = new Date();
    const start = Date.UTC(now.getUTCFullYear(), 0, 0);
    const today = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
    );

    const dayNumber = Math.floor((today - start) / 86400000);

    return (dayNumber - 1) % dailyChallenges.length;
}

function loadDailyChallenge() {
    const challenge = dailyChallenges[getDailyChallengeIndex()];

    const question = document.getElementById("dailyQuestion");
    const optionA = document.getElementById("dailyOptionA");
    const optionB = document.getElementById("dailyOptionB");
    const result = document.getElementById("dailyResult");

    if (!question || !optionA || !optionB || !result) return;

    question.textContent = challenge.question;
    optionA.textContent = challenge.options[0];
    optionB.textContent = challenge.options[1];

    const today = new Date().toISOString().slice(0, 10);
    const savedAnswer = localStorage.getItem("dailyChaosAnswer");
    const savedDate = localStorage.getItem("dailyChaosDate");

    if (savedDate === today && savedAnswer !== null) {
        result.textContent = challenge.reactions[Number(savedAnswer)];
        optionA.disabled = true;
        optionB.disabled = true;
        optionA.style.opacity = ".5";
        optionB.style.opacity = ".5";
    } else {
        result.textContent = "";
        optionA.disabled = false;
        optionB.disabled = false;
        optionA.style.opacity = "1";
        optionB.style.opacity = "1";
    }
}

function answerDaily(choice) {
    const challenge = dailyChallenges[getDailyChallengeIndex()];

    if (choice !== 0 && choice !== 1) return;

    const today = new Date().toISOString().slice(0, 10);

    if (localStorage.getItem("dailyChaosDate") === today) return;

    localStorage.setItem("dailyChaosDate", today);
    localStorage.setItem("dailyChaosAnswer", String(choice));

    document.getElementById("dailyResult").textContent =
        challenge.reactions[choice];

    document.getElementById("dailyOptionA").disabled = true;
    document.getElementById("dailyOptionB").disabled = true;

    document.getElementById("dailyOptionA").style.opacity = ".5";
    document.getElementById("dailyOptionB").style.opacity = ".5";
}

loadDailyChallenge();

function scheduleDailyChallengeRefresh() {
    const now = new Date();

    const nextMidnightUTC = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1
    );

    const delay = nextMidnightUTC - now.getTime() + 1000;

    setTimeout(() => {
        loadDailyChallenge();
        scheduleDailyChallengeRefresh();
    }, delay);
}

scheduleDailyChallengeRefresh();


// MOBILE NAVIGATION

const menuToggle = document.getElementById("menuToggle");

if (menuToggle) {

    menuToggle.addEventListener("click", () => {
        document.querySelector(".nav-links").classList.toggle("open");
    });

}

document.querySelectorAll(".nav-links a").forEach(link => {

    link.addEventListener("click", () => {
        document.querySelector(".nav-links").classList.remove("open");
    });

});