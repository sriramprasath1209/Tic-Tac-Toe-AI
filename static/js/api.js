/**
 * API client module for communicating with the Flask Tic-Tac-Toe backend.
 */

const CONNECTION_ERROR_MESSAGE = "Connection lost, please try again.";

/**
 * Send an HTTP JSON request and return the parsed payload.
 * Throws a user-friendly Error on network failure or non-2xx responses.
 */
async function postJson(url, payload) {
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch (_networkError) {
    throw new Error(CONNECTION_ERROR_MESSAGE);
  }

  let data;
  try {
    data = await response.json();
  } catch (_parseError) {
    throw new Error(CONNECTION_ERROR_MESSAGE);
  }

  if (!response.ok) {
    throw new Error(data.error || CONNECTION_ERROR_MESSAGE);
  }

  return data;
}

/**
 * Submit the human player's move and receive the updated board + AI counter-move.
 */
export async function sendPlayerMove(
  board,
  playerMove,
  difficulty,
  playerSymbol = "X"
) {
  return postJson("/api/move", {
    board,
    player_move: playerMove,
    difficulty,
    player_symbol: playerSymbol,
  });
}

/**
 * Request the AI to play the opening move on a fresh board.
 */
export async function requestAiFirstMove(difficulty, playerSymbol = "X") {
  return postJson("/api/ai-first", {
    difficulty,
    player_symbol: playerSymbol,
  });
}
