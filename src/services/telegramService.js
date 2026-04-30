const fs = require('fs');
const path = require('path');

const TELEGRAM_TOKEN = '8648747920:AAFclvbLj7eVsZPClLjK-E9RWJOAFTwcZZs';
const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;
const CHAT_IDS_FILE = path.join(__dirname, '../../telegram_chat_ids.json');

let chatIds = [];

function loadChatIds() {
  try {
    if (fs.existsSync(CHAT_IDS_FILE)) {
      const data = JSON.parse(fs.readFileSync(CHAT_IDS_FILE, 'utf8'));
      chatIds = data.chatIds || [];
      console.log('Telegram: Chat IDs cargados:', chatIds);
    }
  } catch (error) {
    console.error('Telegram: Error cargando chat IDs:', error.message);
  }
}

function saveChatIds() {
  try {
    fs.writeFileSync(CHAT_IDS_FILE, JSON.stringify({ chatIds }));
    console.log('Telegram: Chat IDs guardados');
  } catch (error) {
    console.error('Telegram: Error guardando chat IDs:', error.message);
  }
}

function addChatId(id) {
  if (!chatIds.includes(id)) {
    chatIds.push(id);
    saveChatIds();
    return true;
  }
  return false;
}

function removeChatId(id) {
  chatIds = chatIds.filter(cid => cid !== id);
  saveChatIds();
}

function getChatIds() {
  return chatIds;
}

async function sendTelegramMessage(message) {
  if (chatIds.length === 0) {
    console.warn('Telegram: No hay chat IDs configurados.');
    return false;
  }

  let successCount = 0;
  for (const chatId of chatIds) {
    try {
      const response = await fetch(
        `${TELEGRAM_API}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: 'HTML'
          })
        }
      );

      const data = await response.json();
      if (data.ok) {
        successCount++;
      }
    } catch (error) {
      console.error(`Error enviando a ${chatId}:`, error.message);
    }
  }
  return successCount > 0;
}

async function sendExpiredMembershipAlert(client) {
  const message = `⚠️ <b>ALERTA DE MEMBRESÍA VENCIDA</b>\n\n👤 Cliente: ${client.firstName} ${client.lastName}\n📋 ID: ${client.idNumber}\n📅 Fecha de vencimiento: ${client.expirationDate ? new Date(client.expirationDate).toLocaleDateString('es-ES') : 'N/A'}`;
  
  return await sendTelegramMessage(message);
}

loadChatIds();

module.exports = { 
  sendTelegramMessage, 
  sendExpiredMembershipAlert, 
  addChatId, 
  removeChatId, 
  getChatIds,
  TELEGRAM_API 
};