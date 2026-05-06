let board = Array(9).fill(""); // 0..8 positions
let currentPlayer = 'X';
let isRunning = false; // true when a match is active
let playerNames = { X: 'Player X', O: 'Player O' }; // customizable names
const WIN_LINES = [
  [0,1,2], [3,4,5], [6,7,8], // rows
  [0,3,6], [1,4,7], [2,5,8], // cols
  [0,4,8], [2,4,6] // diagonals
];

// DOM references
const boardEl = document.getElementById('board');
const turnDisplay = document.getElementById('turnDisplay');
const resetButton = document.getElementById('resetButton');
const startButton = document.getElementById('startButton');
const nameXInput = document.getElementById('nameX');
const nameOInput = document.getElementById('nameO');

// Create 9 cells if not present in HTML
function createBoardDOM(){
  boardEl.innerHTML = '';
  for(let i=0;i<9;i++){
    const cell = document.createElement('button');
    cell.className = 'cell';
    cell.setAttribute('data-index', i);
    cell.setAttribute('aria-label', `Cell ${i+1}`);
    // Attach click handler
    cell.addEventListener('click', () => handleCellClick(i));
    boardEl.appendChild(cell);
  }
}

// Initialize or reinitialize game state
function initGame(){
  board = Array(9).fill('');
  currentPlayer = 'X';
  isRunning = true;
  // Apply names if provided
  const nX = nameXInput.value.trim();
  const nO = nameOInput.value.trim();
  if(nX) playerNames.X = nX; if(nO) playerNames.O = nO;
  updateTurnDisplay();
  renderBoard();
}

// Update the turn display text
function updateTurnDisplay(){
  if(!isRunning){
    turnDisplay.textContent = 'Press Start to begin';
  } else {
    turnDisplay.textContent = `${playerNames[currentPlayer]}'s turn (${currentPlayer})`;
  }
}

// Render board array to DOM cells
function renderBoard(){
  const cells = boardEl.querySelectorAll('.cell');
  cells.forEach((cell, idx) => {
    cell.textContent = board[idx];
    cell.classList.toggle('disabled', !!board[idx] || !isRunning);
    cell.classList.remove('win');
    // Add mark-specific classes so CSS can style X and O differently
    cell.classList.toggle('mark-x', board[idx] === 'X');
    cell.classList.toggle('mark-o', board[idx] === 'O');
  });
}

// Handle a cell click at index
function handleCellClick(index){
  if(!isRunning) return; // ignore clicks when game paused
  // Validate input: cannot overwrite filled cell
  if(board[index] !== '') return;
  // Place the mark
  board[index] = currentPlayer;
  renderBoard();

  // Check for win
  const winInfo = checkWin();
  if(winInfo){
    // We have a winner — show visual effects and announcement
    isRunning = false;
    showWinEffects(winInfo);
    return;
  }

  // Check for draw
  if(checkDraw()){
    isRunning = false;
    turnDisplay.textContent = `It's a draw!`;
    return;
  }

  // No win/draw: switch player
  switchPlayer();
  updateTurnDisplay();
}

// Switch current player X <-> O
function switchPlayer(){
  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';}
function checkWin(){
  for(const line of WIN_LINES){
    const [a,b,c] = line;
    if(board[a] && board[a] === board[b] && board[a] === board[c]){
      return { player: board[a], line };
    }
  }
  return null;
}

// Check for draw (no empty cells)
function checkDraw(){
  return board.every(cell => cell !== '');
}

// Highlight winning cells
function highlightWin(line){
  const cells = boardEl.querySelectorAll('.cell');
  for(const idx of line){
    cells[idx].classList.add('win');
  }
}

// Show win visuals: highlight cells, draw cross-line, and display big announcement
function showWinEffects(winInfo){
  highlightWin(winInfo.line);
  createWinLine(winInfo.line);
  showWinnerAnnouncement(playerNames[winInfo.player]);
}

// Create an SVG line that crosses the winning cells
function createWinLine(line){
  // remove any existing win-line
  const prev = boardEl.querySelector('.win-line-svg');
  if(prev) prev.remove();

  // Prepare positions
  const rect = boardEl.getBoundingClientRect();
  const cells = Array.from(boardEl.querySelectorAll('.cell'));
  const getCenter = (idx) => {
    const c = cells[idx].getBoundingClientRect();
    return { x: (c.left - rect.left) + c.width/2, y: (c.top - rect.top) + c.height/2 };
  };

  const start = getCenter(line[0]);
  const end = getCenter(line[2]);

  // Create SVG and line
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'win-line-svg');
  svg.setAttribute('width', rect.width);
  svg.setAttribute('height', rect.height);
  svg.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
  svg.style.position = 'absolute';
  svg.style.left = 0;
  svg.style.top = 0;

  const lineEl = document.createElementNS(svgNS, 'line');
  lineEl.setAttribute('x1', start.x);
  lineEl.setAttribute('y1', start.y);
  lineEl.setAttribute('x2', end.x);
  lineEl.setAttribute('y2', end.y);
  // Stroke width relative to cell size
  const strokeW = Math.max(8, Math.round(Math.min(rect.width, rect.height) * 0.06));
  lineEl.setAttribute('stroke-width', strokeW);
  svg.appendChild(lineEl);
  boardEl.appendChild(svg);

  // Trigger CSS animation by toggling class
  requestAnimationFrame(() => svg.classList.add('show'));

  // Reposition line if window resizes (cleanup automatically on reset)
  const onResize = () => {
    const r = boardEl.getBoundingClientRect();
    svg.setAttribute('width', r.width);
    svg.setAttribute('height', r.height);
    svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    const s = getCenter(line[0]);
    const e = getCenter(line[2]);
    lineEl.setAttribute('x1', s.x);
    lineEl.setAttribute('y1', s.y);
    lineEl.setAttribute('x2', e.x);
    lineEl.setAttribute('y2', e.y);
  };
  window.addEventListener('resize', onResize);
  // store reference so we can remove listener on clear
  svg.__onResize = onResize;
}

// Show a large, centered winner announcement inside the `.container`
function showWinnerAnnouncement(name){
  // clear any previous
  clearWinnerAnnouncement();
  const container = document.querySelector('.container');
  if(!container) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'winner-announcement';
  wrapper.innerHTML = `\
    <div class="card">\
      <div class="title">${escapeHtml(name)} wins!</div>\
      <div class="subtitle">Congratulations — game over</div>\
    </div>`;
  container.appendChild(wrapper);
}

function clearWinnerAnnouncement(){
  const prev = document.querySelector('.winner-announcement');
  if(prev) prev.remove();
}

// Remove win-line SVG and announcement, and any resize listeners
function clearWinEffects(){
  const svg = boardEl.querySelector('.win-line-svg');
  if(svg){
    if(svg.__onResize) window.removeEventListener('resize', svg.__onResize);
    svg.remove();
  }
  clearWinnerAnnouncement();
}

// Small escape helper to avoid HTML injection via names
function escapeHtml(str){
  return String(str).replace(/[&<>"]/g, (s) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));
}

// Reset the game board but keep player names
function resetGame(){
  board = Array(9).fill('');
  isRunning = false;
  currentPlayer = 'X';
  clearWinEffects();
  renderBoard();
  updateTurnDisplay();
}

// Event handlers for buttons
resetButton.addEventListener('click', () => {
  resetGame();
});

startButton.addEventListener('click', () => {
  initGame();
});

// Initialize DOM and render empty board on load
createBoardDOM();
renderBoard();
updateTurnDisplay();

// Export functions for testing (optional global exposure)
window.ttt = { initGame, resetGame, handleCellClick, board };
