// App State
let currentQuestionIndex = 0;
let score = 0;
let shuffledQuestions = [];
const DEBUG_FIXED_IDS = []; // Set specific IDs to force them (e.g. ["R17-Sup", "R01"]). Leave empty [] for normal mode.
let quizData = []; // Data will be loaded from JSON

// DOM Elements
const startScreen = document.getElementById('start-screen');
const quizScreen = document.getElementById('quiz-screen');
const resultScreen = document.getElementById('result-screen');

const startBtn = document.getElementById('start-btn');
const nextBtn = document.getElementById('next-btn');
const restartBtn = document.getElementById('restart-btn');

const questionCountEl = document.getElementById('question-count');
const scoreDisplayEl = document.getElementById('score-display');
const questionTextEl = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const feedbackEl = document.getElementById('feedback');
const feedbackTextEl = document.getElementById('feedback-text');
const explanationTextEl = document.getElementById('explanation-text');
const referenceTextEl = document.getElementById('reference-text');

const finalScoreEl = document.getElementById('final-score');
const resultMessageEl = document.getElementById('result-message');
const timestampDisplayEl = document.getElementById('timestamp-display');
const verificationCodeDisplayEl = document.getElementById('verification-code-display');

// Event Listeners
startBtn.addEventListener('click', startQuiz);
nextBtn.addEventListener('click', () => {
    currentQuestionIndex++;
    if (currentQuestionIndex < shuffledQuestions.length) {
        showQuestion();
    } else {
        endQuiz();
    }
});
restartBtn.addEventListener('click', startQuiz);

// Initialize
loadQuizData();

async function loadQuizData() {
    try {
        const response = await fetch('quiz-data.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        quizData = await response.json();
        console.log("Quiz data loaded:", quizData);
        startBtn.disabled = false; // Enable start button only after data loads
    } catch (error) {
        console.error("Could not load quiz data:", error);
        questionTextEl.textContent = "クイズデータの読み込みに失敗しました。ローカルサーバー経由で実行しているか確認してください。";
        startBtn.textContent = "データ読み込みエラー";
        startBtn.disabled = true;
    }
}

// Functions
function startQuiz() {
    if (quizData.length === 0) {
        alert("クイズデータが読み込まれていません。");
        return;
    }

    // Reset state
    currentQuestionIndex = 0;
    score = 0;

    // Filter by DEBUG_FIXED_IDS if set
    if (DEBUG_FIXED_IDS.length > 0) {
        shuffledQuestions = quizData.filter(q => DEBUG_FIXED_IDS.includes(q.id));
        // If we want random order among the debug IDs:
        // shuffledQuestions.sort(() => Math.random() - 0.5);
    } else {
        // Shuffle questions and take first 10
        shuffledQuestions = [...quizData].sort(() => Math.random() - 0.5).slice(0, 10);
    }

    // Update UI
    switchScreen('quiz');
    showQuestion();
}

function switchScreen(screenName) {
    // Hide all screens
    [startScreen, quizScreen, resultScreen].forEach(el => {
        el.classList.remove('active');
        el.classList.add('hidden');
    });

    // Show target screen
    if (screenName === 'start') {
        startScreen.classList.remove('hidden');
        startScreen.classList.add('active');
    } else if (screenName === 'quiz') {
        quizScreen.classList.remove('hidden');
        quizScreen.classList.add('active');
    } else if (screenName === 'result') {
        resultScreen.classList.remove('hidden');
        resultScreen.classList.add('active');
    }
}

function showQuestion() {
    const q = shuffledQuestions[currentQuestionIndex];

    // Update Header
    questionCountEl.innerHTML = `問 ${currentQuestionIndex + 1} / ${shuffledQuestions.length} <span class="question-id">(ID: ${q.id})</span>`;
    scoreDisplayEl.textContent = `スコア: ${score}`;

    // Show Question
    let questionHTML = q.question;
    if (q.imageUrl) {
        questionHTML += `<div class="question-image-container"><img src="${q.imageUrl}" alt="Question Diagram" class="question-image"></div>`;
    }
    questionTextEl.innerHTML = questionHTML;

    // Reset Options
    optionsContainer.innerHTML = '';
    feedbackEl.classList.add('hidden');
    nextBtn.classList.add('hidden'); // Only show next after answering? Or show always? Let's hide until answered.

    // Create Options Buttons
    const isMultipleChoice = Array.isArray(q.correct);

    // Add instruction text if multiple choice
    if (isMultipleChoice) {
        let msg = document.createElement('div');
        msg.className = "question-instruction";
        msg.textContent = "（複数選択可：全て選んで回答ボタンを押してください）";
        msg.style.marginBottom = "10px";
        msg.style.fontWeight = "bold";
        msg.style.color = "#555";
        optionsContainer.appendChild(msg);
    }

    // Create options with original indices
    let preparedOptions = q.options.map((opt, index) => ({ text: opt, originalIndex: index }));

    // Shuffle unless explicitly disabled
    if (q.noShuffle !== true) {
        preparedOptions.sort(() => Math.random() - 0.5);
    }

    preparedOptions.forEach((optObj, index) => {
        const btn = document.createElement('button');
        btn.classList.add('option-btn');
        btn.innerHTML = optObj.text;

        // Store original index for checking
        btn.dataset.originalIndex = optObj.originalIndex;

        btn.addEventListener('click', () => {
            if (isMultipleChoice) {
                // Toggle selection
                btn.classList.toggle('selected');
            } else {
                // Single choice immediate submit
                selectAnswer(btn, optObj.originalIndex, q.correct);
            }
        });
        optionsContainer.appendChild(btn);
    });

    // If Multiple Choice, add Submit Button
    if (isMultipleChoice) {
        const submitBtn = document.createElement('button');
        submitBtn.id = 'submit-answer-btn';
        submitBtn.textContent = '回答する';
        submitBtn.classList.add('action-btn'); // Use same style as other action buttons if available
        submitBtn.style.marginTop = '15px';
        submitBtn.style.width = '100%';
        submitBtn.style.padding = '12px';
        submitBtn.style.backgroundColor = '#2196F3';
        submitBtn.style.color = 'white';
        submitBtn.style.border = 'none';
        submitBtn.style.borderRadius = '4px';
        submitBtn.style.fontSize = '16px';
        submitBtn.style.cursor = 'pointer';

        submitBtn.addEventListener('click', () => submitMultipleAnswer(q.correct));
        optionsContainer.appendChild(submitBtn);
    }
}

function submitMultipleAnswer(correctIndices) {
    const buttons = optionsContainer.querySelectorAll('.option-btn');
    const submitBtn = document.getElementById('submit-answer-btn');
    if (submitBtn) submitBtn.remove(); // Remove submit button after answering

    let selectedIndices = [];
    buttons.forEach(btn => {
        if (btn.classList.contains('selected')) {
            selectedIndices.push(parseInt(btn.dataset.originalIndex));
        }
        btn.disabled = true; // Disable interaction
    });

    // Check correctness
    // Requirements: 
    // 1. All correct indices must be in selectedIndices
    // 2. No incorrect indices must be in selectedIndices
    // AND length must match (implied by 1 & 2) or simply sort and compare arrays.

    const missingCorrect = correctIndices.filter(idx => !selectedIndices.includes(idx));
    const wrongSelected = selectedIndices.filter(idx => !correctIndices.includes(idx));

    const isCorrect = (missingCorrect.length === 0) && (wrongSelected.length === 0);

    // Visual Feedback
    buttons.forEach(btn => {
        const originalIdx = parseInt(btn.dataset.originalIndex);

        // If it was a correct answer
        if (correctIndices.includes(originalIdx)) {
            btn.classList.add('correct'); // Green
            // If user missed it, maybe visually indicate? 
            // The 'correct' class usually turns it green. 
            // If they didn't select it, it will just be green (showing it was the answer).
        }

        // If it was selected BUT wrong
        if (selectedIndices.includes(originalIdx) && !correctIndices.includes(originalIdx)) {
            btn.classList.add('wrong'); // Red
        }
    });

    finalizeAnswer(isCorrect);
}

function selectAnswer(selectedBtn, selectedOriginalIndex, correctIndex) {
    // Disable all buttons to prevent double submission
    const buttons = optionsContainer.querySelectorAll('.option-btn');

    // Dataset approach (retrofitting single choice to use new dataset if available, or just keeping logic)
    // We added dataset in showQuestion, so we can use it now for highlighting correct one.

    const isCorrect = selectedOriginalIndex === correctIndex;

    selectedBtn.classList.add(isCorrect ? 'correct' : 'wrong');

    // Highlight correct one if wrong
    if (!isCorrect) {
        buttons.forEach(btn => {
            if (parseInt(btn.dataset.originalIndex) === correctIndex) {
                btn.classList.add('correct');
            }
        });
    }

    buttons.forEach(btn => btn.disabled = true);

    finalizeAnswer(isCorrect);
}

function finalizeAnswer(isCorrect) {
    const q = shuffledQuestions[currentQuestionIndex];

    // Update Score
    if (isCorrect) {
        score++;
        scoreDisplayEl.textContent = `スコア: ${score}`;
        feedbackTextEl.textContent = "正解！";
        feedbackTextEl.style.color = "var(--correct-color)";
    } else {
        feedbackTextEl.textContent = "残念...";
        feedbackTextEl.style.color = "var(--wrong-color)";
    }

    // Show Explanation
    explanationTextEl.innerHTML = q.explanation || "解説はありません。";
    referenceTextEl.textContent = q.reference ? `(${q.reference})` : "";

    // Show Feedback and Next Button
    feedbackEl.classList.remove('hidden');
    nextBtn.classList.remove('hidden');
}

function endQuiz() {
    switchScreen('result');
    finalScoreEl.textContent = `${score} / ${shuffledQuestions.length}`;

    // Generate Verification Code
    const timestamp = getCurrentTimestamp();
    const code = generateVerificationCode(score, timestamp);

    timestampDisplayEl.textContent = timestamp;
    verificationCodeDisplayEl.textContent = code;

    const percentage = (score / shuffledQuestions.length) * 100;
    if (percentage === 100) {
        resultMessageEl.textContent = "完璧です！名人・クイーン級！";
    } else if (percentage >= 80) {
        resultMessageEl.textContent = "素晴らしい！もう少しで満点です。";
    } else if (percentage >= 60) {
        resultMessageEl.textContent = "合格点です。基本はバッチリ。";
    } else {
        resultMessageEl.textContent = "もう少し復習しましょう！";
    }
}
