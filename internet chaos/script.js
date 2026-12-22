const modal = document.getElementById("gameModal");
const modalBody = document.getElementById("modalBody");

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
    canvas.height = 1080;

    const gradient = ctx.createLinearGradient(0, 0, 1080, 1080);
    gradient.addColorStop(0, "#171221");
    gradient.addColorStop(1, "#09090e");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = 5;
    ctx.strokeRect(35, 35, 1010, 1010);

    ctx.fillStyle = "#b5ff4a";
    ctx.font = "bold 38px Arial";
    ctx.fillText("INTERNET CHAOS", 80, 110);

    ctx.fillStyle = "#aaaaaa";
    ctx.font = "22px Arial";
    ctx.fillText("THE INTERNET WASN'T READY.", 80, 155);

    const gameNames = {
        problem: "AM I THE PROBLEM?",
        cooked: "HOW COOKED AM I?",
        delulu: "DELULU UNIVERSITY"
    };

    ctx.fillStyle = "#b5ff4a";
    ctx.font = "bold 28px Arial";
    ctx.fillText(gameNames[currentGame], 80, 320);

    const title = card.querySelector("h2").textContent;
    const score = card.querySelector(".share-score").childNodes[0].textContent.trim();
    const description = card.querySelector(".share-description").textContent.trim();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 65px Arial";
    ctx.fillText(title.toUpperCase(), 80, 440, 900);

    ctx.fillStyle = "#b5ff4a";
    ctx.font = "bold 150px Arial";
    ctx.fillText(score, 80, 650);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px Arial";
    ctx.fillText("CHAOS SCORE", 85, 710);

    ctx.fillStyle = "#cccccc";
    ctx.font = "28px Arial";

    const words = description.split(" ");
    let line = "";
    let y = 810;

    for (const word of words) {
        const testLine = line + word + " ";

        if (ctx.measureText(testLine).width > 900) {
            ctx.fillText(line, 80, y);
            line = word + " ";
            y += 42;
        } else {
            line = testLine;
        }
    }

    ctx.fillText(line, 80, y);

    ctx.fillStyle = "#b5ff4a";
    ctx.font = "bold 27px Arial";
    ctx.fillText("WHAT'S YOUR CHAOS LEVEL?  ↗", 80, 980);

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

    const shareText = "I just discovered my chaos level on Internet Chaos 😂. What's yours?";

    if (
        navigator.canShare &&
        navigator.canShare({ files: [file] })
    ) {
        try {
            await navigator.share({
                title: "My Internet Chaos Result",
                text: shareText,
                files: [file]
            });
        } catch (error) {}
    } else {
        await downloadResultCard();
        alert("Your result card has been downloaded. Share it with your friends! 😂");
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

function showCourt() {

    openModal();

    modalBody.innerHTML = `
        <span class="section-label">THE PEOPLE'S COURT</span>

        <h2>Unpopular Opinion Court ⚖️</h2>

        <p>Present your controversial opinion. The jury is absolutely not neutral.</p>

        <textarea id="opinionInput" maxlength="300"
            placeholder="I think pineapple belongs on pizza..."
            style="width:100%;height:120px;background:#ffffff0b;border:1px solid #ffffff25;color:white;padding:15px;border-radius:8px;resize:vertical;margin-top:15px;font:inherit;"></textarea>

        <button class="modal-action" onclick="submitOpinion()">
            SUBMIT TO THE JURY ↗
        </button>

        <div id="courtResult"></div>
    `;
}


function submitOpinion() {

    const input = document.getElementById("opinionInput");

    const opinion = input.value.trim();

    if (opinion.length < 5) {
        alert("That's not an opinion. Give the jury something to work with!");
        return;
    }

    const verdicts = [
        ["NOT GUILTY! 🟢", "The jury has considered your argument. You may be onto something."],
        ["GUILTY! 🔴", "Absolutely unacceptable. The jury is disappointed in you."],
        ["UNDER REVIEW ⚖️", "This opinion has divided the jury. We need more evidence."],
        ["CONTROVERSIAL! 💀", "Half the jury agrees. The other half wants your phone number."]
    ];

    const verdict = verdicts[Math.floor(Math.random() * verdicts.length)];

    const opinions = JSON.parse(localStorage.getItem("chaosOpinions") || "[]");

    opinions.push({
        text: opinion,
        verdict: verdict[0],
        date: new Date().toLocaleDateString()
    });

    localStorage.setItem("chaosOpinions", JSON.stringify(opinions));

    document.getElementById("courtResult").innerHTML = `
        <div class="result-box">
            <h3>${verdict[0]}</h3>
            <p>"${escapeHTML(opinion)}"</p>
            <p>${verdict[1]}</p>
        </div>

        <button class="modal-action" onclick="shareResult('${escapeHTML(verdict[0])}')">
            SHARE YOUR CASE ↗
        </button>

        <button class="modal-option" onclick="showCourt()">
            SUBMIT ANOTHER OPINION ↻
        </button>
    `;
}


// THE IMPOSTOR

const impostorWords = [
    ["Pizza", "Burger"],
    ["Football", "Basketball"],
    ["Netflix", "YouTube"],
    ["Beach", "Swimming pool"],
    ["Coffee", "Tea"],
    ["Cat", "Dog"],
    ["Rice", "Pasta"],
    ["Airport", "Bus station"],
    ["Doctor", "Nurse"],
    ["Lion", "Tiger"],
    ["iPhone", "Samsung"],
    ["Wedding", "Birthday"]
];


function showImpostor() {

    openModal();

    modalBody.innerHTML = `
        <span class="section-label">MULTIPLAYER CHAOS</span>

        <h2>The Impostor 🎮</h2>

        <p>One player gets a different word. Everyone else gets the same word.</p>

        <div class="result-box">
            <h3>HOW TO PLAY</h3>
            <p>1. Pass the phone around.</p>
            <p>2. Everyone secretly checks their word.</p>
            <p>3. Discuss and identify the impostor.</p>
        </div>

        <button class="modal-action" onclick="startImpostor()">
            START GAME ↗
        </button>
    `;
}


function startImpostor() {

    let input = prompt("How many players? Choose between 3 and 10:", "4");

    if (input === null) return;

    const players = Math.max(3, Math.min(10, Number(input) || 4));

    const words = impostorWords[Math.floor(Math.random() * impostorWords.length)];

    const impostor = Math.floor(Math.random() * players);

    let current = 0;

    function nextPlayer() {

        if (current >= players) {

            modalBody.innerHTML = `
                <span class="section-label">THE GAME IS ON</span>

                <h2>Everyone has their word. 👀</h2>

                <div class="result-box">
                    <h3>YOUR MISSION</h3>
                    <p>Take turns describing your word without saying it directly.</p>
                    <p>Ask questions. Watch reactions. Find the impostor.</p>
                </div>

                <button class="modal-action" onclick="voteImpostor(${players}, ${impostor})">
                    VOTE FOR THE IMPOSTOR ↗
                </button>

                <button class="modal-option" onclick="showImpostor()">
                    NEW GAME ↻
                </button>
            `;

            return;
        }

        const word = current === impostor ? words[1] : words[0];

        modalBody.innerHTML = `
            <span class="section-label">PRIVATE SCREEN — NO CHEATING</span>

            <h2>Player ${current + 1}</h2>

            <p>Pass the phone to this player. Nobody else should look!</p>

            <button class="modal-action" onclick="revealImpostorWord('${escapeHTML(word)}')">
                REVEAL MY WORD 👀
            </button>

            <div id="wordReveal"></div>
        `;
    }

    window.revealImpostorWord = function(word) {

        document.getElementById("wordReveal").innerHTML = `
            <div class="result-box">
                <h3>${word}</h3>
                <p>Memorise your word. Don't let anyone see!</p>
            </div>

            <button class="modal-action" onclick="nextImpostorPlayer()">
                HIDE & PASS PHONE ↗
            </button>
        `;
    };

    window.nextImpostorPlayer = function() {

        current++;

        nextPlayer();
    };

    nextPlayer();
}


function voteImpostor(players, impostor) {

    const vote = prompt(`Who do you suspect? Enter a player number (1–${players}):`);

    if (vote === null) return;

    const selected = Math.max(1, Math.min(players, Number(vote) || 1));

    const caught = selected - 1 === impostor;

    modalBody.innerHTML = `
        <span class="section-label">THE FINAL VERDICT</span>

        <h2>${caught ? "IMPOSTOR CAUGHT! 🎯" : "THE IMPOSTOR ESCAPED! 💀"}</h2>

        <div class="result-box">
            <h3>PLAYER ${impostor + 1} WAS THE IMPOSTOR</h3>

            <p>${caught
                ? "Well done, detectives. Your friendship survives another day."
                : "The impostor played you all. Trust nobody next time."
            }</p>
        </div>

        <button class="modal-action" onclick="showImpostor()">
            PLAY AGAIN ↻
        </button>
    `;
}


// DAILY CHALLENGE

function answerDaily(choice) {

    const result = document.getElementById("dailyResult");

    const messages = choice === "search"
        ? [
            "Your browser history has requested legal representation. 😂",
            "Brave. Very brave. Your search history knows too much.",
            "The FBI just added you to a group chat. 💀"
        ]
        : [
            "You chose psychological warfare. Interesting. 💀",
            "Imagine your thoughts being read aloud at a family gathering. 😭",
            "Your brain has officially requested privacy."
        ];

    result.textContent = messages[Math.floor(Math.random() * messages.length)];

    document.querySelectorAll(".daily-options button").forEach(button => {
        button.disabled = true;
        button.style.opacity = ".5";
    });
}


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