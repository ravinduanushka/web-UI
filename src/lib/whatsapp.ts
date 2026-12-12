import { WHATSAPP_GREETING, WHATSAPP_NUMBER } from '@/config/constants';

// opens a chat with a ready typed first message
export const whatsappUrl = (number = WHATSAPP_NUMBER, text = WHATSAPP_GREETING) =>
  `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
