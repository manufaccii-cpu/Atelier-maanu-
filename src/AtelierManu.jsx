

import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  Menu, X, Search, Home, Dumbbell, Utensils, HeartPulse, BookOpen,
  Bookmark, Wallet, Calendar as CalendarIcon, Sparkles, CheckSquare,
  Plus, Edit3, Trash2, Check, Star, TrendingUp, Bell, PiggyBank,
  Layers, CheckCircle2, Clock, Lock, LogOut, ShieldAlert, Mail
} from 'lucide-react';

// ============================================================================
// 1. INICIALIZAÇÃO DO FIREBASE (FORA DO COMPONENTE)
// ============================================================================
const ALLOWED_OWNER_EMAIL = 'manuellafacci908@gmail.com';

const isAuthorizedOwner = (authUser) => {
  if (!authUser || !authUser.email) return false;
  return authUser.email.trim().toLowerCase() === ALLOWED_OWNER_EMAIL;
};

const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : {
        apiKey: 'AIzaSyBUWkJytwNoxxjE4ZXI60_T65lKye_c7_4',
        authDomain: 'atelier-d68a8.firebaseapp.com',
        projectId: 'atelier-d68a8',
        storageBucket: 'atelier-d68a8.firebasestorage.app',
        messagingSenderId: '644779212007',
        appId: '1:644779212007:web:2c451ab748466f79b3b642'
      };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'atelier-manu-app';

// ============================================================================
// 2. CONSTANTES, DADOS BASE E UTILITÁRIOS DO ATELIER MANU
// ============================================================================
const getTodayStr = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .split('T')[0];
};

const formatDateBR = (isoDate) => {
  if (!isoDate || !isoDate.includes('-')) return isoDate || '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
};

// 6 Emoções selecionáveis + estado inicial Neutro (SEM EMOJIS)
const EMOTIONS = [
  { id: 'feliz', label: 'Feliz', color: '#FDE68A', textColor: '#78350F' },
  { id: 'animada', label: 'Animada', color: '#F9A89B', textColor: '#7C2D12' },
  { id: 'concentrada', label: 'Concentrada', color: '#BAE6FD', textColor: '#0C4A6E' },
  { id: 'ansiosa', label: 'Ansiosa', color: '#DDD6FE', textColor: '#4C1D95' },
  { id: 'triste', label: 'Triste', color: '#BFDBFE', textColor: '#1E3A8A' },
  { id: 'com_raiva', label: 'Com raiva', color: '#FECACA', textColor: '#7F1D1D' }
];

// Perguntas diárias rotativas para o carrossel do Journal
const JOURNAL_PROMPTS = [
  {
    id: 'autoconhecimento_1',
    theme: 'autoconhecimento',
    question: 'O que trouxe calma ou leveza para a sua mente hoje?',
    gradient: 'from-[#A7F3D0]/75 via-[#FFFBF5] to-[#BAE6FD]/60'
  },
  {
    id: 'sentimentos_1',
    theme: 'sentimentos',
    question: 'Qual emoção pediu mais acolhimento e escuta ao longo do dia?',
    gradient: 'from-[#F8BBD0]/75 via-[#FFFBF5] to-[#FDE68A]/60'
  },
  {
    id: 'criatividade_1',
    theme: 'criatividade',
    question: 'Se hoje fosse uma cor, uma música ou uma cena, qual seria?',
    gradient: 'from-[#DDD6FE]/80 via-[#FFFBF5] to-[#F8BBD0]/55'
  },
  {
    id: 'estudos_1',
    theme: 'estudos',
    question: 'Qual descoberta ou assunto despertou sua curiosidade recentemente?',
    gradient: 'from-[#FDE68A]/85 via-[#FFFBF5] to-[#F9A89B]/55'
  },
  {
    id: 'objetivos_1',
    theme: 'objetivos',
    question: 'Qual pequeno passo gentil você pode dar hoje em direção aos seus sonhos?',
    gradient: 'from-[#BAE6FD]/80 via-[#FFFBF5] to-[#A7F3D0]/60'
  },
  {
    id: 'relacoes_1',
    theme: 'relações pessoais',
    question: 'Quem fez você sorrir ou se sentir compreendida nos últimos dias?',
    gradient: 'from-[#F9A89B]/75 via-[#FFFBF5] to-[#FDE68A]/65'
  },
  {
    id: 'cotidiano_1',
    theme: 'experiências cotidianas',
    question: 'Qual detalhe simples da rotina mereceu sua atenção hoje?',
    gradient: 'from-[#A7F3D0]/70 via-[#FFFBF5] to-[#DDD6FE]/60'
  },
  {
    id: 'futuro_1',
    theme: 'planos para o futuro',
    question: 'O que a Manu do futuro agradeceria por você estar cultivando agora?',
    gradient: 'from-[#DDD6FE]/75 via-[#FFFBF5] to-[#BAE6FD]/65'
  },
  {
    id: 'reflexoes_1',
    theme: 'reflexões',
    question: 'O que você aprendeu sobre seus próprios limites esta semana?',
    gradient: 'from-[#F8BBD0]/70 via-[#FFFBF5] to-[#A7F3D0]/60'
  }
];

// Práticas de Yoga estruturadas por nível e duração
const YOGA_PRACTICES = [
  {
    id: 'yoga_despertar_10',
    title: 'Despertar Suave e Respiração',
    level: 'Iniciante',
    duration: 10,
    focus: 'Mobilidade matinal e presença corporal',
    color: '#A7F3D0',
    steps: [
      { pose: 'Respiração Consciente (Sukhasana)', time: '2 min', desc: 'Sente-se confortavelmente, alongue a coluna e faça respirações profundas pelo nariz.' },
      { pose: 'Gato e Vaca (Marjaryasana-Bitilasana)', time: '3 min', desc: 'Em quatro apoios, mobilize suavemente a coluna sincronizando inspiração e expiração.' },
      { pose: 'Postura da Criança (Balasana)', time: '3 min', desc: 'Sente-se sobre os calcanhares, estenda os braços à frente e relaxe os ombros.' },
      { pose: 'Torção Sentada Suave', time: '2 min', desc: 'Gire o tronco delicadamente para cada lado mantendo o peito aberto.' }
    ]
  },
  {
    id: 'yoga_foco_20',
    title: 'Clareza Mental e Equilíbrio',
    level: 'Iniciante',
    duration: 20,
    focus: 'Concentração antes dos estudos',
    color: '#BAE6FD',
    steps: [
      { pose: 'Saudação ao Sol Adaptada', time: '6 min', desc: 'Sequência fluida conectando respiração e movimento para aquecer o corpo.' },
      { pose: 'Postura da Árvore (Vrksasana)', time: '5 min', desc: 'Apoie um pé na panturrilha ou coxa oposta, fixando o olhar em um ponto calmo.' },
      { pose: 'Guerreiro II (Virabhadrasana II)', time: '5 min', desc: 'Abra a base das pernas, estenda os braços e sustente a postura com firmeza tranquila.' },
      { pose: 'Relaxamento Final (Savasana)', time: '4 min', desc: 'Deite-se de costas e solte completamente o peso do corpo no tapete.' }
    ]
  },
  {
    id: 'yoga_fluxo_30',
    title: 'Vinyasa Fluido e Vitalidade',
    level: 'Intermediário',
    duration: 30,
    focus: 'Energia, força leve e fluidez',
    color: '#FDE68A',
    steps: [
      { pose: 'Aquecimento Core e Prancha', time: '6 min', desc: 'Ative o centro do corpo alternando cachorro olhando para baixo e prancha alta.' },
      { pose: 'Fluxo Guerreiro I e Ângulo Lateral', time: '10 min', desc: 'Transições dinâmicas entre posturas em pé fortalecendo pernas e abertura torácica.' },
      { pose: 'Meia Ponte (Setu Bandhasana)', time: '7 min', desc: 'Eleve o quadril suavemente abrindo o peito e alongando os flexores do quadril.' },
      { pose: 'Savasana e Escaneamento Corporal', time: '7 min', desc: 'Descanso profundo observando a respiração natural.' }
    ]
  },
  {
    id: 'yoga_restaurativo_45',
    title: 'Prática Restaurativa Profunda',
    level: 'Avançado',
    duration: 45,
    focus: 'Desaceleração profunda e soltura emocional',
    color: '#DDD6FE',
    steps: [
      { pose: 'Pranayama Nadi Shodhana', time: '8 min', desc: 'Respiração alternada pelas narinas para equilibrar o sistema nervoso.' },
      { pose: 'Saudação Clássica e Aberturas de Quadril', time: '15 min', desc: 'Sequência completa incluindo Pombo (Eka Pada Rajakapotasana) com permanência consciente.' },
      { pose: 'Inversão Suave (Viparita Karani)', time: '12 min', desc: 'Pernas elevadas apoiadas na parede para descanso circulatório e mental.' },
      { pose: 'Yoga Nidra Curto', time: '10 min', desc: 'Relaxamento guiado de atenção plena em cada parte do corpo.' }
    ]
  }
];

// Baralho simbólico de 22 Arcanos Maiores para reflexão diária
const TAROT_DECK = [
  { name: 'O Louco', meaning: 'Novos começos, espontaneidade e abertura para aprender.', advice: 'Permita-se dar o primeiro passo com curiosidade leve, sem exigir perfeição imediata.' },
  { name: 'O Mago', meaning: 'Criatividade, iniciativa e consciência dos próprios recursos.', advice: 'Você já possui ferramentas valiosas hoje; organize suas ideias e coloque uma delas em prática.' },
  { name: 'A Sacerdotisa', meaning: 'Intuição, silêncio interior e sabedoria reflexiva.', advice: 'Reserve alguns minutos de quietude para ouvir o que sua intuição está sinalizando.' },
  { name: 'A Imperatriz', meaning: 'Nutrição criativa, afeto e florescimento.', advice: 'Cuide de si com carinho e dê espaço para seus projetos criativos crescerem no tempo certo.' },
  { name: 'O Imperador', meaning: 'Estrutura, organização e clareza de limites.', advice: 'Estruturar sua rotina hoje trará tranquilidade e liberdade para o restante da semana.' },
  { name: 'O Hierofante', meaning: 'Estudo, tradição e busca por sentido profundo.', advice: 'Aprofunde-se em um tema que inspira seus valores e compartilhe aprendizados.' },
  { name: 'Os Enamorados', meaning: 'Escolhas conscientes e alinhamento com o coração.', advice: 'Observe quais decisões refletem quem você realmente é hoje.' },
  { name: 'O Carro', meaning: 'Direção, foco e determinação serena.', advice: 'Mantenha o foco no que é essencial e conduza sua energia com equilíbrio.' },
  { name: 'A Força', meaning: 'Coragem gentil, paciência e autocompaixão.', advice: 'A verdadeira força nasce da gentileza com suas próprias emoções.' },
  { name: 'O Eremita', meaning: 'Introspecção, discernimento e autodescoberta.', advice: 'Olhar para dentro ajuda a clarear prioridades sem pressa.' },
  { name: 'A Roda da Fortuna', meaning: 'Ciclos naturais, movimento e adaptação.', advice: 'Acolha as mudanças do momento com flexibilidade e confiança no processo.' },
  { name: 'A Justiça', meaning: 'Equilíbrio, honestidade e coerência.', advice: 'Busque harmonia entre seus deveres, seus estudos e seu descanso.' },
  { name: 'O Pendurado', meaning: 'Nova perspectiva, pausa e ressignificação.', advice: 'Observar uma situação por outro ângulo pode revelar soluções inesperadas.' },
  { name: 'A Transformação', meaning: 'Renovação, encerramento de ciclos e amadurecimento.', advice: 'Deixe ir hábitos que não fazem mais sentido para abrir espaço ao novo.' },
  { name: 'A Temperança', meaning: 'Moderação, alquimia interior e serenidade.', advice: 'Misture dedicação e pausa na medida certa para manter seu bem-estar.' },
  { name: 'O Diabo (Sombra)', meaning: 'Consciência sobre apegos, autocrítica ou excessos.', advice: 'Observe com honestidade onde você tem se cobrado além do necessário.' },
  { name: 'A Torre', meaning: 'Insight súbito e reconstrução autêntica.', advice: 'Quando uma ideia antiga cai, abre-se espaço para algo mais verdadeiro.' },
  { name: 'A Estrela', meaning: 'Esperança, inspiração e renovação emocional.', advice: 'Confie na sua luz própria e cultive pensamentos que nutrem sua paz.' },
  { name: 'A Lua', meaning: 'Sonhos, sensibilidade e mundo emocional.', advice: 'Acolha suas oscilações emocionais sem julgamento; escreva sobre elas.' },
  { name: 'O Sol', meaning: 'Vitalidade, alegria, clareza e expressão autêntica.', advice: 'Celebre suas pequenas conquistas de hoje com presença e gratidão.' },
  { name: 'O Julgamento', meaning: 'Despertar, compreensão e renovação de propósito.', advice: 'Reconheça o quanto você já evoluiu até aqui.' },
  { name: 'O Mundo', meaning: 'Integração, plenitude e conclusão harmoniosa.', advice: 'Sinta a satisfação de integrar corpo, mente, estudos e criatividade.' }
];

// ============================================================================
// 3. COMPONENTE DA MASCOTE OFICIAL: CAPIVARINHA 3D ESTILIZADA (7 ESTADOS)
// ============================================================================
const CapybaraAvatar = ({
  emotion = 'neutra',
  size = 235,
  showBackdrop = true,
  className = ''
}) => {
  const expr = useMemo(() => {
    switch (emotion) {
      case 'feliz':
        return {
          bodyTransform: 'translate(0, 0) rotate(0deg)',
          headTransform: 'translate(0, -2) rotate(-2deg)',
          leftEarTransform: 'rotate(-6 108 98)',
          rightEarTransform: 'rotate(6 212 98)',
          eyeMode: 'happy_arc',
          leftBrow: 'M 110 124 Q 124 116 138 123',
          rightBrow: 'M 182 123 Q 196 116 210 124',
          mouth: 'M 142 186 Q 160 202 178 186',
          mouthFill: '#D97B72',
          blushOpacity: 0.65,
          tear: false,
          sweat: false,
          sparkle: false,
          angerMarks: false,
          focusLines: false
        };
      case 'animada':
        return {
          bodyTransform: 'translate(0, -5) scale(1.02)',
          headTransform: 'translate(0, -7) rotate(3deg)',
          leftEarTransform: 'rotate(-16 108 98) translate(0, -3)',
          rightEarTransform: 'rotate(16 212 98) translate(0, -3)',
          eyeMode: 'sparkle_wide',
          leftBrow: 'M 108 118 Q 124 107 139 118',
          rightBrow: 'M 181 118 Q 196 107 212 118',
          mouth: 'M 140 183 Q 160 209 180 183 Q 160 190 140 183 Z',
          mouthFill: '#CC5A54',
          blushOpacity: 0.75,
          tear: false,
          sweat: false,
          sparkle: true,
          angerMarks: false,
          focusLines: false
        };
      case 'concentrada':
        return {
          bodyTransform: 'translate(0, 2) scale(1.01)',
          headTransform: 'translate(0, 4) rotate(0deg)',
          leftEarTransform: 'rotate(4 108 98)',
          rightEarTransform: 'rotate(-4 212 98)',
          eyeMode: 'focused',
          leftBrow: 'M 110 126 L 140 131',
          rightBrow: 'M 180 131 L 210 126',
          mouth: 'M 147 190 Q 160 191 173 190',
          mouthFill: 'none',
          blushOpacity: 0.25,
          tear: false,
          sweat: false,
          sparkle: false,
          angerMarks: false,
          focusLines: true
        };
      case 'ansiosa':
        return {
          bodyTransform: 'translate(0, 4) scale(0.98, 1.01)',
          headTransform: 'translate(0, 5) rotate(-3deg)',
          leftEarTransform: 'rotate(14 108 98)',
          rightEarTransform: 'rotate(-14 212 98)',
          eyeMode: 'anxious',
          leftBrow: 'M 110 131 Q 124 122 139 120',
          rightBrow: 'M 181 120 Q 196 122 210 131',
          mouth: 'M 142 192 Q 151 186 160 192 Q 169 198 178 191',
          mouthFill: 'none',
          blushOpacity: 0.45,
          tear: false,
          sweat: true,
          sparkle: false,
          angerMarks: false,
          focusLines: false
        };
      case 'triste':
        return {
          bodyTransform: 'translate(0, 6) scale(0.99, 0.97)',
          headTransform: 'translate(0, 9) rotate(-4deg)',
          leftEarTransform: 'rotate(24 108 98) translate(-3, 5)',
          rightEarTransform: 'rotate(-24 212 98) translate(3, 5)',
          eyeMode: 'sad',
          leftBrow: 'M 110 133 Q 124 126 139 121',
          rightBrow: 'M 181 121 Q 196 126 210 133',
          mouth: 'M 144 196 Q 160 184 176 196',
          mouthFill: 'none',
          blushOpacity: 0.2,
          tear: true,
          sweat: false,
          sparkle: false,
          angerMarks: false,
          focusLines: false
        };
      case 'com_raiva':
        return {
          bodyTransform: 'translate(0, 1) scale(1.03, 0.98)',
          headTransform: 'translate(0, 3) rotate(0deg)',
          leftEarTransform: 'rotate(18 108 98) translate(-2, 3)',
          rightEarTransform: 'rotate(-18 212 98) translate(2, 3)',
          eyeMode: 'angry',
          leftBrow: 'M 110 120 L 141 134',
          rightBrow: 'M 179 134 L 210 120',
          mouth: 'M 143 195 Q 160 185 177 195',
          mouthFill: 'none',
          blushOpacity: 0.7,
          tear: false,
          sweat: false,
          sparkle: false,
          angerMarks: true,
          focusLines: false
        };
      default:
        return {
          bodyTransform: 'translate(0, 0)',
          headTransform: 'translate(0, 0)',
          leftEarTransform: 'rotate(0 108 98)',
          rightEarTransform: 'rotate(0 212 98)',
          eyeMode: 'neutral',
          leftBrow: 'M 112 126 Q 125 121 138 125',
          rightBrow: 'M 182 125 Q 195 121 208 126',
          mouth: 'M 146 189 Q 160 196 174 189',
          mouthFill: 'none',
          blushOpacity: 0.4,
          tear: false,
          sweat: false,
          sparkle: false,
          angerMarks: false,
          focusLines: false
        };
    }
  }, [emotion]);

  const blobColor = useMemo(() => {
    const found = EMOTIONS.find((e) => e.id === emotion);
    return found ? found.color : '#A7F3D0';
  }, [emotion]);

  const uid = useMemo(() => `capy_${Math.random().toString(36).slice(2, 8)}`, []);

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none transition-transform duration-500 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 320 320"
        className="w-full h-full overflow-visible drop-shadow-[0_12px_20px_rgba(92,58,33,0.12)]"
      >
        <defs>
          <radialGradient id={`${uid}_furMain`} cx="40%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#E6B382" />
            <stop offset="52%" stopColor="#C88D55" />
            <stop offset="88%" stopColor="#A66D3B" />
            <stop offset="100%" stopColor="#8C5629" />
          </radialGradient>

          <radialGradient id={`${uid}_furLight`} cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#F5D3AE" />
            <stop offset="65%" stopColor="#DFAA78" />
            <stop offset="100%" stopColor="#BF844E" />
          </radialGradient>

          <radialGradient id={`${uid}_snout3D`} cx="42%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#9C643C" />
            <stop offset="58%" stopColor="#734322" />
            <stop offset="100%" stopColor="#4F2B13" />
          </radialGradient>

          <radialGradient id={`${uid}_ear3D`} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#824E2B" />
            <stop offset="70%" stopColor="#593117" />
            <stop offset="100%" stopColor="#3D1F0C" />
          </radialGradient>

          <radialGradient id={`${uid}_blush`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F9A89B" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#F9A89B" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`${uid}_groundShadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6E4726" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#6E4726" stopOpacity="0" />
          </radialGradient>
        </defs>

        {showBackdrop && (
          <path
            d="M160 28 C194 18, 226 38, 234 70 C268 76, 290 108, 280 142 C300 170, 290 212, 258 226 C256 260, 224 286, 188 276 C164 298, 122 294, 106 268 C70 272, 42 242, 52 208 C28 182, 32 140, 62 122 C56 86, 82 56, 118 60 C128 38, 144 32, 160 28 Z"
            fill={blobColor}
            className="transition-colors duration-500"
          />
        )}

        <ellipse cx="160" cy="276" rx="74" ry="15" fill={`url(#${uid}_groundShadow)`} />

        <g transform={expr.bodyTransform} className="transition-transform duration-500">
          <path
            d="M 96 236 C 92 194, 118 172, 160 172 C 202 172, 228 194, 224 236 C 221 266, 198 276, 160 276 C 122 276, 99 266, 96 236 Z"
            fill={`url(#${uid}_furMain)`}
          />
          <ellipse cx="160" cy="236" rx="42" ry="32" fill={`url(#${uid}_furLight)`} opacity="0.65" />

          <path
            d="M 118 242 C 115 262, 122 276, 134 276 C 145 276, 149 264, 147 244 Z"
            fill={`url(#${uid}_furMain)`}
          />
          <path
            d="M 202 242 C 205 262, 198 276, 186 276 C 175 276, 171 264, 173 244 Z"
            fill={`url(#${uid}_furMain)`}
          />
          <path
            d="M 127 271 L 127 275 M 135 271 L 135 275 M 185 271 L 185 275 M 193 271 L 193 275"
            stroke="#6E411E"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        <g transform={expr.headTransform} className="transition-transform duration-500">
          <g transform={expr.leftEarTransform} className="transition-transform duration-300">
            <ellipse cx="106" cy="96" rx="19" ry="22" transform="rotate(-24 106 96)" fill={`url(#${uid}_ear3D)`} />
            <ellipse cx="108" cy="98" rx="10" ry="13" transform="rotate(-24 108 98)" fill="#A86E44" opacity="0.55" />
          </g>

          <g transform={expr.rightEarTransform} className="transition-transform duration-300">
            <ellipse cx="214" cy="96" rx="19" ry="22" transform="rotate(24 214 96)" fill={`url(#${uid}_ear3D)`} />
            <ellipse cx="212" cy="98" rx="10" ry="13" transform="rotate(24 212 98)" fill="#A86E44" opacity="0.55" />
          </g>

          <path
            d="M 94 146 C 92 104, 118 82, 160 82 C 202 82, 228 104, 226 146 C 224 188, 198 212, 160 212 C 122 212, 96 188, 94 146 Z"
            fill={`url(#${uid}_furMain)`}
          />
          <ellipse cx="160" cy="98" rx="38" ry="12" fill="#F7D8B7" opacity="0.35" />

          <ellipse cx="110" cy="166" rx="18" ry="11" fill={`url(#${uid}_blush)`} opacity={expr.blushOpacity} />
          <ellipse cx="210" cy="166" rx="18" ry="11" fill={`url(#${uid}_blush)`} opacity={expr.blushOpacity} />

          <path
            d="M 118 164 C 118 143, 136 135, 160 135 C 184 135, 202 143, 202 164 C 202 187, 186 204, 160 204 C 134 204, 118 187, 118 164 Z"
            fill={`url(#${uid}_snout3D)`}
          />
          <ellipse cx="160" cy="145" rx="26" ry="7" fill="#BA8258" opacity="0.45" />

          <ellipse cx="143" cy="156" rx="5.5" ry="3.5" transform="rotate(-22 143 156)" fill="#2E1607" />
          <ellipse cx="177" cy="156" rx="5.5" ry="3.5" transform="rotate(22 177 156)" fill="#2E1607" />

          <path d="M 160 163 L 160 186" stroke="#3B1E0B" strokeWidth="2.8" strokeLinecap="round" />

          <g fill="#3B1E0B" opacity="0.65">
            <circle cx="131" cy="170" r="1.6" />
            <circle cx="136" cy="176" r="1.6" />
            <circle cx="189" cy="170" r="1.6" />
            <circle cx="184" cy="176" r="1.6" />
          </g>

          <path
            d={expr.mouth}
            stroke="#3B1E0B"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={expr.mouthFill}
            className="transition-all duration-300"
          />

          <path
            d={expr.leftBrow}
            stroke="#4A2710"
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
            className="transition-all duration-300"
          />
          <path
            d={expr.rightBrow}
            stroke="#4A2710"
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
            className="transition-all duration-300"
          />

          {expr.eyeMode === 'happy_arc' ? (
            <g stroke="#291407" strokeWidth="4.2" strokeLinecap="round" fill="none">
              <path d="M 113 139 Q 124 127 135 139" />
              <path d="M 185 139 Q 196 127 207 139" />
            </g>
          ) : (
            <>
              <g transform="translate(124, 138)">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="13"
                  ry={expr.eyeMode === 'focused' ? 10 : expr.eyeMode === 'sad' ? 11.5 : 13.5}
                  fill="#241106"
                />
                <circle cx="-4" cy="-4.5" r="4.2" fill="#FFFFFF" />
                <circle cx="4.5" cy="3.5" r="2" fill="#FFFFFF" opacity="0.85" />
                {expr.eyeMode === 'sparkle_wide' && (
                  <path d="M 3 -6 L 4.5 -3 L 7.5 -1.5 L 4.5 0 L 3 3 L 1.5 0 L -1.5 -1.5 L 1.5 -3 Z" fill="#FDE68A" />
                )}
              </g>

              <g transform="translate(196, 138)">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="13"
                  ry={expr.eyeMode === 'focused' ? 10 : expr.eyeMode === 'sad' ? 11.5 : 13.5}
                  fill="#241106"
                />
                <circle cx="-4" cy="-4.5" r="4.2" fill="#FFFFFF" />
                <circle cx="4.5" cy="3.5" r="2" fill="#FFFFFF" opacity="0.85" />
                {expr.eyeMode === 'sparkle_wide' && (
                  <path d="M 3 -6 L 4.5 -3 L 7.5 -1.5 L 4.5 0 L 3 3 L 1.5 0 L -1.5 -1.5 L 1.5 -3 Z" fill="#FDE68A" />
                )}
              </g>
            </>
          )}

          {expr.tear && (
            <path d="M 111 150 Q 106 161 111 166 Q 116 161 111 150 Z" fill="#BAE6FD" opacity="0.95" />
          )}
          {expr.sweat && (
            <path
              d="M 218 112 Q 213 123 218 128 Q 223 123 218 112 Z"
              fill="#E0F2FE"
              stroke="#7DD3FC"
              strokeWidth="1.2"
            />
          )}
          {expr.angerMarks && (
            <path
              d="M 206 94 L 212 100 L 218 94 M 206 106 L 212 100 L 218 106"
              stroke="#E05244"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {expr.sparkle && (
            <g fill="#FFFBF5" opacity="0.95">
              <path d="M 82 94 L 85 102 L 93 105 L 85 108 L 82 116 L 79 108 L 71 105 L 79 102 Z" />
              <path d="M 238 88 L 240 94 L 246 96 L 240 98 L 238 104 L 236 98 L 230 96 L 236 94 Z" />
            </g>
          )}
          {expr.focusLines && (
            <g stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" opacity="0.85">
              <path d="M 80 124 L 88 127" />
              <path d="M 240 124 L 232 127" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};

// ============================================================================
// 4. GRÁFICO DE BARRAS PASTEL SVG RESPONSIVO (ALIMENTADO POR DADOS REAIS)
// ============================================================================
const PastelBarChart = ({
  data = [],
  barColor = '#F9A89B',
  unit = '',
  emptyMessage = 'Ainda não há registros suficientes para exibir o gráfico.'
}) => {
  if (!data || data.length === 0 || data.every((d) => Number(d.value) === 0)) {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 bg-[#FAF7F2] rounded-2xl text-center">
        <TrendingUp className="w-7 h-7 text-[#B8AFA6] mb-2" />
        <p className="text-sm text-[#7A7067]">{emptyMessage}</p>
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => Number(d.value) || 0), 1);

  return (
    <div className="w-full pt-2">
      <div className="flex items-end justify-between gap-2 h-40 px-2">
        {data.map((item, idx) => {
          const val = Number(item.value) || 0;
          const heightPct = Math.max((val / maxVal) * 100, val > 0 ? 8 : 2);
          return (
            <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end">
              <span className="text-[11px] font-semibold text-[#5C534A] mb-1 opacity-90">
                {val > 0 ? `${val}${unit}` : ''}
              </span>
              <div className="w-full max-w-[34px] bg-[#F3EDE4] rounded-full h-28 flex items-end overflow-hidden p-0.5">
                <div
                  className="w-full rounded-full transition-all duration-500"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: item.color || barColor
                  }}
                />
              </div>
              <span className="text-[11px] font-medium text-[#7A7067] mt-2 truncate max-w-full">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 5. MODAL GENÉRICO REUTILIZÁVEL (MOBILE-FIRST)
// ============================================================================
const Modal = ({ isOpen, onClose, title, subtitle, accentColor = '#F8BBD0', children }) => {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2D2620]/35 backdrop-blur-[2px] p-0 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#FFFBF5] rounded-t-[32px] sm:rounded-[32px] max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 pt-5 pb-4 flex items-center justify-between"
          style={{ backgroundColor: `${accentColor}55` }}
        >
          <div>
            <h3 className="text-lg font-bold text-[#2D2620]">{title}</h3>
            {subtitle && <p className="text-xs text-[#6E645B] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-[#3D352E] transition"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">{children}</div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. APLICATIVO PRINCIPAL: ATELIER MANU
// ============================================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [emailInput, setEmailInput] = useState(ALLOWED_OWNER_EMAIL);
  const [syncStatus, setSyncStatus] = useState('bloqueado');
  const [activeTab, setActiveTab] = useState('inicio');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const isAuthorized = useMemo(() => isAuthorizedOwner(user), [user]);

  const [moodLogs, setMoodLogs] = useState([]);
  const [journalEntries, setJournalEntries] = useState([]);
  const [workouts, setWorkouts] = useState([]);
  const [meals, setMeals] = useState([]);
  const [medications, setMedications] = useState([]);
  const [medLogs, setMedLogs] = useState([]);
  const [sleepLogs, setSleepLogs] = useState([]);
  const [yogaLogs, setYogaLogs] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [studySessions, setStudySessions] = useState([]);
  const [newspaperLogs, setNewspaperLogs] = useState([]);
  const [consumedItems, setConsumedItems] = useState([]);
  const [financeItems, setFinanceItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [tarotLogs, setTarotLogs] = useState([]);
  const [spiritualNotes, setSpiritualNotes] = useState([]);
  const [dailyTasks, setDailyTasks] = useState([]);
  const [userSettings, setUserSettings] = useState({
    studyGoalHours: 3,
    birthCity: '',
    birthTime: '',
    customExpenseCats: ['Saúde', 'Lazer', 'Estética', 'Alimentação', 'Transporte'],
    customSavingsCats: ['Transporte 2', 'Wishlist', 'Emergência', 'Futuro'],
    customConsumedCats: [
      'Coisas legais que aprendi',
      'Livros',
      'Filmes',
      'Séries',
      'Documentários',
      'Podcasts',
      'Ideias que quero incorporar à minha vida'
    ]
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const clearAllPersonalState = () => {
    setMoodLogs([]);
    setJournalEntries([]);
    setWorkouts([]);
    setMeals([]);
    setMedications([]);
    setMedLogs([]);
    setSleepLogs([]);
    setYogaLogs([]);
    setSubjects([]);
    setStudySessions([]);
    setNewspaperLogs([]);
    setConsumedItems([]);
    setFinanceItems([]);
    setEvents([]);
    setTarotLogs([]);
    setSpiritualNotes([]);
    setDailyTasks([]);
    setSelectedEmotion('neutra');
  };

  useEffect(() => {
    setAuthLoading(true);
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (!u) {
        clearAllPersonalState();
        setSyncStatus('bloqueado');
      } else if (!isAuthorizedOwner(u)) {
        clearAllPersonalState();
        setSyncStatus('nao_autorizado');
        setAuthError(
          `A conta "${u.email || 'desconhecida'}" não está autorizada. Este espaço é exclusivo para ${ALLOWED_OWNER_EMAIL}.`
        );
      } else {
        setAuthError('');
        setSyncStatus('salvo');
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || !isAuthorizedOwner(user)) {
      clearAllPersonalState();
      return;
    }

    const uid = user.uid;
    const baseCol = (name) => collection(db, 'artifacts', appId, 'users', uid, name);

    const unsubs = [
      onSnapshot(baseCol('mood_logs'), (snap) => {
        setMoodLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setSyncStatus('salvo');
      }, () => setSyncStatus('erro')),
      onSnapshot(baseCol('journal_entries'), (snap) => {
        setJournalEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('workouts'), (snap) => {
        setWorkouts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('meals'), (snap) => {
        setMeals(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('medications'), (snap) => {
        setMedications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('med_logs'), (snap) => {
        setMedLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('sleep_logs'), (snap) => {
        setSleepLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('yoga_logs'), (snap) => {
        setYogaLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('subjects'), (snap) => {
        setSubjects(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('study_sessions'), (snap) => {
        setStudySessions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('newspaper_logs'), (snap) => {
        setNewspaperLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('consumed_items'), (snap) => {
        setConsumedItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('finance_items'), (snap) => {
        setFinanceItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('events'), (snap) => {
        setEvents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('tarot_logs'), (snap) => {
        setTarotLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('spiritual_notes'), (snap) => {
        setSpiritualNotes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(baseCol('daily_tasks'), (snap) => {
        setDailyTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, () => {}),
      onSnapshot(doc(db, 'artifacts', appId, 'users', uid, 'settings', 'preferences'), (snap) => {
        if (snap.exists()) setUserSettings((prev) => ({ ...prev, ...snap.data() }));
      }, () => {})
    ];

    return () => unsubs.forEach((u) => u());
  }, [user]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
        } catch (redirectErr) {
          setAuthError('Não foi possível iniciar o login com Google neste navegador.');
        }
      } else {
        setAuthError(err?.message || 'Falha ao autenticar com Google.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleOwnerSignIn = async (e) => {
    e.preventDefault();
    setAuthError('');
    const normalizedEmail = (emailInput || ALLOWED_OWNER_EMAIL).trim().toLowerCase();
    if (normalizedEmail !== ALLOWED_OWNER_EMAIL) {
      setAuthError(`Acesso permitido apenas para ${ALLOWED_OWNER_EMAIL}.`);
      return;
    }
    await handleGoogleSignIn();
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      clearAllPersonalState();
      setAuthError('');
    } finally {
      setAuthBusy(false);
    }
  };

  const saveRecord = async (colName, data, id = null) => {
    if (!user || !isAuthorizedOwner(user)) {
      showToast('Acesso não autorizado para salvar registros.');
      return;
    }
    setSyncStatus('conectando');
    try {
      const colRef = collection(db, 'artifacts', appId, 'users', user.uid, colName);
      if (id) {
        await updateDoc(doc(colRef, id), { ...data, ownerEmail: ALLOWED_OWNER_EMAIL, updatedAt: Date.now() });
      } else {
        await addDoc(colRef, { ...data, ownerEmail: ALLOWED_OWNER_EMAIL, createdAt: Date.now() });
      }
      setSyncStatus('salvo');
      showToast('Salvo no Atelier Manu');
    } catch (e) {
      console.error(e);
      setSyncStatus('erro');
      showToast('Erro ao salvar registro');
    }
  };

  const removeRecord = async (colName, id) => {
    if (!user || !isAuthorizedOwner(user) || !id) {
      showToast('Acesso não autorizado para excluir registros.');
      return;
    }
    setSyncStatus('conectando');
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, colName, id));
      setSyncStatus('salvo');
      showToast('Registro excluído');
    } catch (e) {
      console.error(e);
      setSyncStatus('erro');
    }
  };

  const updateSettings = async (patch) => {
    if (!user || !isAuthorizedOwner(user)) return;
    const next = { ...userSettings, ...patch, ownerEmail: ALLOWED_OWNER_EMAIL };
    setUserSettings(next);
    try {
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'preferences'), next, { merge: true });
      showToast('Preferências atualizadas');
    } catch (e) {
      console.error(e);
    }
  };

  const CATEGORIES = [
    { id: 'inicio', label: 'Início', icon: Home, color: '#F8BBD0', text: '#881337' },
    { id: 'treino', label: 'Treino', icon: Dumbbell, color: '#F9A89B', text: '#7C2D12' },
    { id: 'dieta', label: 'Dieta', icon: Utensils, color: '#A7F3D0', text: '#064E3B' },
    { id: 'rastreadores', label: 'Rastreadores', icon: HeartPulse, color: '#BAE6FD', text: '#0C4A6E' },
    { id: 'estudos', label: 'Estudos', icon: BookOpen, color: '#FDE68A', text: '#78350F' },
    { id: 'consumidos', label: 'Consumidos', icon: Bookmark, color: '#DDD6FE', text: '#4C1D95' },
    { id: 'financas', label: 'Finanças', icon: Wallet, color: '#A7F3D0', text: '#065F46' },
    { id: 'progresso_agenda', label: 'Progresso e Agenda', icon: CalendarIcon, color: '#BAE6FD', text: '#075985' },
    { id: 'espiritualidade', label: 'Espiritualidade', icon: Sparkles, color: '#DDD6FE', text: '#5B21B6' },
    { id: 'cotidiano', label: 'Cotidiano', icon: CheckSquare, color: '#FDE68A', text: '#713F12' }
  ];

  const todayStr = getTodayStr();
  const todayMoodObj = useMemo(() => {
    const found = moodLogs
      .filter((m) => m.date === todayStr)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
    return found || null;
  }, [moodLogs, todayStr]);

  const [selectedEmotion, setSelectedEmotion] = useState('neutra');

  useEffect(() => {
    if (todayMoodObj?.emotion) {
      setSelectedEmotion(todayMoodObj.emotion);
    }
  }, [todayMoodObj]);

  const handleSelectEmotion = async (emotionId) => {
    if (!user || !isAuthorizedOwner(user)) return;
    setSelectedEmotion(emotionId);
    if (todayMoodObj) {
      await saveRecord('mood_logs', { emotion: emotionId, date: todayStr }, todayMoodObj.id);
    } else {
      await saveRecord('mood_logs', { emotion: emotionId, date: todayStr });
    }
  };

  if (authLoading || !user || !isAuthorized) {
    const signedInOtherAccount = Boolean(user && !isAuthorized);
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#2D2620] font-sans antialiased flex items-center justify-center px-4 py-8">
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
          body { font-family: 'Plus Jakarta Sans', 'Nunito', sans-serif; background-color: #FAF7F2; }
          .font-display { font-family: 'Nunito', sans-serif; }
        `}</style>

        <div className="w-full max-w-md bg-[#FFFBF5] rounded-[36px] p-6 sm:p-8 shadow-[0_14px_36px_rgba(45,38,32,0.07)] border border-[#EDE6DC]/80 space-y-5 text-center">
          <div className="flex flex-col items-center">
            <CapybaraAvatar emotion={signedInOtherAccount ? 'com_raiva' : 'concentrada'} size={136} showBackdrop={true} />
            <span className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8BBD0]/60 text-[#881337] text-[11px] font-extrabold uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5" />
              <span>Acesso Restrito</span>
            </span>
            <h1 className="font-display font-black text-3xl text-[#2D2620] mt-2">Atelier Manu</h1>
            <p className="text-xs text-[#6E645B] mt-1">
              Espaço pessoal protegido. Somente a conta autorizada pode visualizar ou alterar seus registros.
            </p>
          </div>

          {authLoading ? (
            <div className="py-6 text-xs font-bold text-[#7A7067]">Verificando sessão segura...</div>
          ) : signedInOtherAccount ? (
            <div className="p-4 rounded-2xl bg-[#FECACA]/55 text-[#7F1D1D] space-y-3 text-left">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#B91C1C]" />
                <div className="text-xs space-y-1">
                  <p className="font-extrabold">Conta sem permissão de acesso</p>
                  <p>
                    Você entrou como <span className="font-bold">{user.email}</span>. Nenhum dado pessoal, diário, saúde ou finanças foi carregado.
                  </p>
                  <p>Entre com <span className="font-bold">{ALLOWED_OWNER_EMAIL}</span> para desbloquear.</p>
                </div>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignOut}
                className="w-full py-2.5 rounded-2xl bg-[#7F1D1D] text-white text-xs font-bold flex items-center justify-center gap-2 transition hover:opacity-95"
              >
                <LogOut className="w-4 h-4" />
                <span>Sair desta conta e trocar</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4 text-left">
              {authError && (
                <div className="p-3 rounded-2xl bg-[#FECACA]/60 text-[#7F1D1D] text-xs font-semibold">
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-4 rounded-2xl bg-[#1F1C1A] hover:bg-[#36312E] text-[#FFFBF5] text-xs font-extrabold flex items-center justify-center gap-2 transition active:scale-98"
              >
                <Mail className="w-4 h-4 text-[#FDE68A]" />
                <span>{authBusy ? 'Conectando...' : `Entrar com Google (${ALLOWED_OWNER_EMAIL})`}</span>
              </button>

              <form onSubmit={handleOwnerSignIn} className="space-y-2.5 pt-1">
                <div>
                  <label className="text-[11px] font-bold text-[#5C534A]">E-mail autorizado</label>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-2xl bg-[#FAF7F2] text-xs font-semibold text-[#2D2620] outline-none focus:ring-2 focus:ring-[#F8BBD0]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 rounded-2xl bg-[#BAE6FD] hover:bg-[#A5DCFC] text-[#0C4A6E] text-xs font-extrabold transition"
                >
                  {authBusy ? 'Verificando...' : 'Continuar sem senha com Google'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2D2620] font-sans antialiased selection:bg-[#F8BBD0] selection:text-[#2D2620] overflow-x-hidden pb-28">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        body { font-family: 'Plus Jakarta Sans', 'Nunito', sans-serif; background-color: #FAF7F2; }
        .font-display { font-family: 'Nunito', sans-serif; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.25s ease-out; }
      `}</style>

      {toastMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#2D2620] text-[#FFFBF5] text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-[#A7F3D0]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-[#FAF7F2]/90 backdrop-blur-md px-4 sm:px-6 pt-3 pb-2.5">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            onClick={() => setDrawerOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFFBF5] hover:bg-[#F8BBD0]/40 text-[#2D2620] font-semibold text-sm shadow-[0_2px_10px_rgba(45,38,32,0.04)] transition active:scale-95"
          >
            <Menu className="w-4 h-4" />
            <span>Menu</span>
          </button>

          <div className="flex items-center gap-2">
            {activeTab !== 'inicio' && (
              <span className="text-xs font-bold uppercase tracking-wider text-[#6E645B] bg-[#FFFBF5] px-3 py-1.5 rounded-full">
                {CATEGORIES.find((c) => c.id === activeTab)?.label}
              </span>
            )}
            <span
              title={syncStatus === 'salvo' ? 'Dados sincronizados na nuvem' : 'Sincronizando...'}
              className="w-2.5 h-2.5 rounded-full transition-colors"
              style={{
                backgroundColor:
                  syncStatus === 'salvo' ? '#34D399' : syncStatus === 'conectando' ? '#FBBF24' : '#F87171'
              }}
            />
          </div>

          <button
            onClick={() => setGlobalSearchOpen(true)}
            className="w-10 h-10 rounded-full bg-[#FFFBF5] hover:bg-[#BAE6FD]/50 flex items-center justify-center text-[#2D2620] shadow-[0_2px_10px_rgba(45,38,32,0.04)] transition active:scale-95"
            aria-label="Buscar no Atelier"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-2">
        {activeTab === 'inicio' && (
          <HomeSection
            selectedEmotion={selectedEmotion}
            onSelectEmotion={handleSelectEmotion}
            moodLogs={moodLogs}
            journalEntries={journalEntries}
            onSaveJournal={(data, id) => saveRecord('journal_entries', data, id)}
            onDeleteJournal={(id) => removeRecord('journal_entries', id)}
            onNavigate={setActiveTab}
            todayStats={{
              studiesCount: studySessions.filter((s) => s.date === todayStr).length,
              tasksDone: dailyTasks.filter((t) => (t.completedDates || []).includes(todayStr)).length,
              tasksTotal: dailyTasks.length,
              eventsToday: events.filter((e) => e.date === todayStr).length
            }}
          />
        )}

        {activeTab === 'treino' && (
          <WorkoutSection
            workouts={workouts}
            onSave={(data, id) => saveRecord('workouts', data, id)}
            onDelete={(id) => removeRecord('workouts', id)}
          />
        )}

        {activeTab === 'dieta' && (
          <DietSection
            meals={meals}
            onSave={(data, id) => saveRecord('meals', data, id)}
            onDelete={(id) => removeRecord('meals', id)}
          />
        )}

        {activeTab === 'rastreadores' && (
          <TrackersSection
            medications={medications}
            medLogs={medLogs}
            sleepLogs={sleepLogs}
            yogaLogs={yogaLogs}
            onSaveRecord={saveRecord}
            onDeleteRecord={removeRecord}
          />
        )}

        {activeTab === 'estudos' && (
          <StudiesSection
            subjects={subjects}
            studySessions={studySessions}
            newspaperLogs={newspaperLogs}
            studyGoalHours={userSettings.studyGoalHours || 3}
            onUpdateGoal={(hours) => updateSettings({ studyGoalHours: hours })}
            onSaveRecord={saveRecord}
            onDeleteRecord={removeRecord}
          />
        )}

        {activeTab === 'consumidos' && (
          <ConsumedSection
            items={consumedItems}
            categories={userSettings.customConsumedCats || []}
            onAddCategory={(newCat) =>
              updateSettings({
                customConsumedCats: Array.from(new Set([...(userSettings.customConsumedCats || []), newCat]))
              })
            }
            onSave={(data, id) => saveRecord('consumed_items', data, id)}
            onDelete={(id) => removeRecord('consumed_items', id)}
          />
        )}

        {activeTab === 'financas' && (
          <FinanceSection
            items={financeItems}
            expenseCategories={userSettings.customExpenseCats || []}
            savingsCategories={userSettings.customSavingsCats || []}
            onAddCategory={(type, newCat) => {
              if (type === 'gasto') {
                updateSettings({
                  customExpenseCats: Array.from(new Set([...(userSettings.customExpenseCats || []), newCat]))
                });
              } else {
                updateSettings({
                  customSavingsCats: Array.from(new Set([...(userSettings.customSavingsCats || []), newCat]))
                });
              }
            }}
            onSave={(data, id) => saveRecord('finance_items', data, id)}
            onDelete={(id) => removeRecord('finance_items', id)}
          />
        )}

        {activeTab === 'progresso_agenda' && (
          <ProgressAndAgendaSection
            events={events}
            onSaveEvent={(data, id) => saveRecord('events', data, id)}
            onDeleteEvent={(id) => removeRecord('events', id)}
            analyticsData={{
              moodLogs,
              sleepLogs,
              workouts,
              yogaLogs,
              studySessions,
              newspaperLogs,
              meals,
              dailyTasks
            }}
          />
        )}

        {activeTab === 'espiritualidade' && (
          <SpiritualitySection
            tarotLogs={tarotLogs}
            spiritualNotes={spiritualNotes}
            userSettings={userSettings}
            onUpdateSettings={updateSettings}
            onSaveRecord={saveRecord}
            onDeleteRecord={removeRecord}
          />
        )}

        {activeTab === 'cotidiano' && (
          <DailyRoutineSection
            tasks={dailyTasks}
            onSave={(data, id) => saveRecord('daily_tasks', data, id)}
            onDelete={(id) => removeRecord('daily_tasks', id)}
          />
        )}
      </main>

      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-[#FFFBF5]/95 backdrop-blur-md px-3 py-2 rounded-full shadow-[0_10px_30px_rgba(45,38,32,0.10)] flex items-center gap-1.5 border border-[#EDE6DC]/60">
        <button
          onClick={() => setActiveTab('inicio')}
          className={`flex items-center gap-1.5 pl-2 pr-3.5 py-1.5 rounded-full text-xs font-bold transition ${
            activeTab === 'inicio'
              ? 'bg-[#F8BBD0] text-[#881337]'
              : 'text-[#6E645B] hover:bg-[#FAF7F2]'
          }`}
        >
          <CapybaraAvatar emotion={selectedEmotion} size={26} showBackdrop={false} />
          <span>Início</span>
        </button>

        <button
          onClick={() => setActiveTab('progresso_agenda')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition ${
            activeTab === 'progresso_agenda'
              ? 'bg-[#BAE6FD] text-[#0C4A6E]'
              : 'text-[#6E645B] hover:bg-[#FAF7F2]'
          }`}
        >
          <CalendarIcon className="w-4 h-4" />
          <span>Agenda</span>
        </button>

        <button
          onClick={() => setActiveTab('estudos')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition ${
            activeTab === 'estudos'
              ? 'bg-[#FDE68A] text-[#78350F]'
              : 'text-[#6E645B] hover:bg-[#FAF7F2]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Estudos</span>
        </button>

        <button
          onClick={() => setDrawerOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-bold text-[#2D2620] bg-[#FAF7F2] hover:bg-[#DDD6FE]/60 transition"
        >
          <Layers className="w-4 h-4" />
          <span>10 Áreas</span>
        </button>
      </nav>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#2D2620]/30 backdrop-blur-[2px] flex animate-fadeIn"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-[84%] max-w-xs bg-[#FFFBF5] h-full p-6 flex flex-col justify-between overflow-y-auto rounded-r-[36px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2.5">
                  <CapybaraAvatar emotion={selectedEmotion} size={44} showBackdrop={true} />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#9C8F84] block">
                      Mascote Oficial
                    </span>
                    <h2 className="text-xl font-black font-display text-[#2D2620]">Atelier Manu</h2>
                  </div>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="w-9 h-9 rounded-full bg-[#FAF7F2] flex items-center justify-center text-[#2D2620]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1.5">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isActive = activeTab === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setActiveTab(cat.id);
                        setDrawerOpen(false);
                      }}
                      className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-left font-bold text-sm transition ${
                        isActive ? 'scale-[1.01] shadow-sm' : 'hover:bg-[#FAF7F2]'
                      }`}
                      style={{
                        backgroundColor: isActive ? cat.color : 'transparent',
                        color: isActive ? cat.text : '#3D352E'
                      }}
                    >
                      <span
                        className="w-8 h-8 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: isActive ? 'rgba(255,255,255,0.65)' : `${cat.color}88` }}
                      >
                        <Icon className="w-4 h-4" style={{ color: cat.text }} />
                      </span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#EDE6DC] text-xs text-[#8A7E72] flex items-center justify-between">
              <span className="truncate max-w-[165px]" title={user?.email || ''}>
                {user?.email}
              </span>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  handleSignOut();
                }}
                className="px-2.5 py-1 rounded-full bg-[#FECACA]/70 text-[#7F1D1D] font-bold flex items-center gap-1"
              >
                <LogOut className="w-3 h-3" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        title="Buscar no Atelier Manu"
        subtitle="Encontre anotações, livros, compromissos ou treinos salvos"
        accentColor="#BAE6FD"
      >
        <input
          type="text"
          value={globalSearchQuery}
          onChange={(e) => setGlobalSearchQuery(e.target.value)}
          placeholder="Digite uma palavra-chave..."
          className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F2] text-sm outline-none focus:ring-2 focus:ring-[#BAE6FD]"
          autoFocus
        />
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {globalSearchQuery.trim().length < 2 ? (
            <p className="text-xs text-[#8A7E72] text-center py-4">
              Digite pelo menos 2 letras para pesquisar em todo o seu histórico.
            </p>
          ) : (
            (() => {
              const q = globalSearchQuery.toLowerCase();
              const results = [
                ...journalEntries
                  .filter((j) => (j.answer || '').toLowerCase().includes(q) || (j.question || '').toLowerCase().includes(q))
                  .map((j) => ({ type: 'Journal', title: j.question, sub: j.answer, tab: 'inicio' })),
                ...consumedItems
                  .filter((c) => (c.title || '').toLowerCase().includes(q) || (c.notes || '').toLowerCase().includes(q))
                  .map((c) => ({ type: c.category, title: c.title, sub: c.notes, tab: 'consumidos' })),
                ...events
                  .filter((e) => (e.title || '').toLowerCase().includes(q))
                  .map((e) => ({ type: 'Agenda', title: e.title, sub: formatDateBR(e.date), tab: 'progresso_agenda' })),
                ...workouts
                  .filter((w) => (w.name || '').toLowerCase().includes(q))
                  .map((w) => ({ type: 'Treino', title: w.name, sub: `${w.duration} min`, tab: 'treino' }))
              ];

              if (results.length === 0) {
                return <p className="text-xs text-[#8A7E72] text-center py-4">Nenhum registro encontrado.</p>;
              }

              return results.map((r, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setActiveTab(r.tab);
                    setGlobalSearchOpen(false);
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#BAE6FD]/40 transition"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0C4A6E] bg-[#BAE6FD] px-2 py-0.5 rounded-full">
                    {r.type}
                  </span>
                  <p className="font-bold text-sm text-[#2D2620] mt-1">{r.title}</p>
                  {r.sub && <p className="text-xs text-[#6E645B] line-clamp-1 mt-0.5">{r.sub}</p>}
                </button>
              ));
            })()
          )}
        </div>
      </Modal>
    </div>
  );
}

// ============================================================================
// SEÇÃO 1: PÁGINA INICIAL (CAPIVARINHA PROTAGONISTA + EMOÇÕES + JOURNAL)
// ============================================================================
function HomeSection({
  selectedEmotion,
  onSelectEmotion,
  moodLogs,
  journalEntries,
  onSaveJournal,
  onDeleteJournal,
  onNavigate,
  todayStats
}) {
  const todayStr = getTodayStr();
  const [journalModal, setJournalModal] = useState(null);
  const [answerText, setAnswerText] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);

  const dailyOrderedPrompts = useMemo(() => {
    const daySeed = new Date().getDate() + new Date().getMonth() * 31;
    const rotated = [...JOURNAL_PROMPTS];
    const shift = daySeed % rotated.length;
    return [...rotated.slice(shift), ...rotated.slice(0, shift)];
  }, []);

  const openAnswerModal = (prompt) => {
    const existing = journalEntries.find(
      (e) => e.date === todayStr && e.promptId === prompt.id
    );
    setJournalModal({ prompt, existing });
    setAnswerText(existing ? existing.answer : '');
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!answerText.trim() || !journalModal) return;
    await onSaveJournal(
      {
        date: todayStr,
        promptId: journalModal.prompt.id,
        theme: journalModal.prompt.theme,
        question: journalModal.prompt.question,
        answer: answerText.trim()
      },
      journalModal.existing?.id || null
    );
    setJournalModal(null);
    setAnswerText('');
  };

  return (
    <div className="space-y-7 animate-fadeIn">
      <div className="text-center pt-1">
        <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tight text-[#2D2620]">
          MANU
        </h1>
        <p className="text-sm sm:text-base font-medium text-[#7A7067] mt-1">
          Como você está hoje?
        </p>
      </div>

      <div className="flex flex-col items-center">
        <CapybaraAvatar emotion={selectedEmotion} size={240} showBackdrop={true} />

        <div className="mt-4 flex flex-wrap justify-center gap-2 max-w-md">
          {EMOTIONS.map((emo) => {
            const active = selectedEmotion === emo.id;
            return (
              <button
                key={emo.id}
                onClick={() => onSelectEmotion(emo.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95 ${
                  active ? 'scale-105 shadow-sm ring-2 ring-[#2D2620]/15' : 'opacity-85 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: active ? emo.color : '#FFFBF5',
                  color: active ? emo.textColor : '#5C534A'
                }}
              >
                {emo.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-extrabold text-[#2D2620]">Journal de hoje</h2>
          <button
            onClick={() => setHistoryOpen(true)}
            className="text-xs font-bold text-[#6E645B] hover:text-[#2D2620] underline underline-offset-4"
          >
            Ver registros ({journalEntries.length})
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory">
          {dailyOrderedPrompts.map((prompt) => {
            const answeredToday = journalEntries.find(
              (e) => e.date === todayStr && e.promptId === prompt.id
            );
            return (
              <div
                key={prompt.id}
                className={`snap-center shrink-0 w-[250px] sm:w-[270px] rounded-[30px] p-5 bg-gradient-to-br ${prompt.gradient} flex flex-col justify-between min-h-[215px] shadow-[0_8px_24px_rgba(45,38,32,0.05)]`}
              >
                <div>
                  <span className="text-[11px] font-semibold text-[#7A7067] lowercase">
                    sobre {prompt.theme}
                  </span>
                  <h3 className="text-base font-extrabold text-[#2D2620] leading-snug mt-1.5">
                    {prompt.question}
                  </h3>
                  {answeredToday && (
                    <p className="mt-2.5 text-xs text-[#4A423B] bg-white/75 rounded-2xl p-2.5 line-clamp-2 italic">
                      “{answeredToday.answer}”
                    </p>
                  )}
                </div>

                <button
                  onClick={() => openAnswerModal(prompt)}
                  className="mt-4 w-full py-3 rounded-2xl bg-[#1F1C1A] hover:bg-[#36312E] text-[#FFFBF5] text-xs font-bold tracking-wide transition active:scale-95"
                >
                  {answeredToday ? 'Editar resposta' : 'Escrever agora'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {moodLogs.length > 0 && (
        <div className="p-4 rounded-3xl bg-[#FFFBF5] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#2D2620]">Humor registrado recentemente</span>
            <button
              onClick={() => onNavigate('progresso_agenda')}
              className="text-[11px] font-bold text-[#6E645B] hover:text-[#2D2620]"
            >
              Ver linha do tempo
            </button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {[...moodLogs]
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
              .slice(0, 7)
              .map((m) => {
                const emoObj = EMOTIONS.find((e) => e.id === m.emotion);
                return (
                  <div
                    key={m.id}
                    className="shrink-0 px-3 py-2 rounded-2xl bg-[#FAF7F2] flex items-center gap-2"
                  >
                    <CapybaraAvatar emotion={m.emotion || 'neutra'} size={36} showBackdrop={true} />
                    <div>
                      <span className="text-[11px] font-extrabold text-[#2D2620] block">
                        {emoObj?.label || 'Neutra'}
                      </span>
                      <span className="text-[10px] text-[#8A7E72] block">
                        {m.date ? `${m.date.slice(8, 10)}/${m.date.slice(5, 7)}` : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <button
          onClick={() => onNavigate('estudos')}
          className="p-4 rounded-3xl bg-[#FDE68A]/75 text-left transition hover:scale-[1.02]"
        >
          <span className="text-[11px] font-bold text-[#78350F] block">Estudos</span>
          <span className="text-lg font-black text-[#2D2620] mt-0.5 block">
            {todayStats.studiesCount} sessões
          </span>
        </button>

        <button
          onClick={() => onNavigate('cotidiano')}
          className="p-4 rounded-3xl bg-[#A7F3D0]/75 text-left transition hover:scale-[1.02]"
        >
          <span className="text-[11px] font-bold text-[#064E3B] block">Cotidiano</span>
          <span className="text-lg font-black text-[#2D2620] mt-0.5 block">
            {todayStats.tasksDone}/{todayStats.tasksTotal}
          </span>
        </button>

        <button
          onClick={() => onNavigate('progresso_agenda')}
          className="p-4 rounded-3xl bg-[#BAE6FD]/80 text-left transition hover:scale-[1.02]"
        >
          <span className="text-[11px] font-bold text-[#0C4A6E] block">Agenda</span>
          <span className="text-lg font-black text-[#2D2620] mt-0.5 block">
            {todayStats.eventsToday} hoje
          </span>
        </button>
      </div>

      <Modal
        isOpen={Boolean(journalModal)}
        onClose={() => setJournalModal(null)}
        title={journalModal ? `Sobre ${journalModal.prompt.theme}` : 'Journal'}
        subtitle={formatDateBR(todayStr)}
        accentColor="#F8BBD0"
      >
        {journalModal && (
          <form onSubmit={handleSaveEntry} className="space-y-4">
            <p className="text-base font-extrabold text-[#2D2620]">
              {journalModal.prompt.question}
            </p>
            <textarea
              rows={5}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Escreva livremente seus pensamentos..."
              className="w-full p-4 rounded-2xl bg-[#FAF7F2] text-sm text-[#2D2620] outline-none focus:ring-2 focus:ring-[#F9A89B]"
              required
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setJournalModal(null)}
                className="px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-xs font-bold text-[#6E645B]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold"
              >
                Salvar no Journal
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Histórico do Journal"
        subtitle="Suas reflexões organizadas por data"
        accentColor="#DDD6FE"
      >
        {journalEntries.length === 0 ? (
          <div className="flex flex-col items-center text-center py-6 space-y-2">
            <CapybaraAvatar emotion="neutra" size={76} showBackdrop={true} />
            <p className="text-sm text-[#7A7067]">
              Você ainda não salvou respostas no journal. Escolha um card na tela inicial para começar!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {[...journalEntries]
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
              .map((entry) => (
                <div key={entry.id} className="p-4 rounded-2xl bg-[#FAF7F2] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#DDD6FE] text-[#4C1D95]">
                      {formatDateBR(entry.date)} • {entry.theme}
                    </span>
                    <button
                      onClick={() => onDeleteJournal(entry.id)}
                      className="text-[#9C8F84] hover:text-[#D94848] p-1"
                      aria-label="Excluir registro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs font-bold text-[#2D2620]">{entry.question}</p>
                  <p className="text-sm text-[#4A423B] whitespace-pre-line">{entry.answer}</p>
                </div>
              ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// SEÇÃO 2: TREINO
// ============================================================================
function WorkoutSection({ workouts, onSave, onDelete }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    modality: 'Musculação',
    date: getTodayStr(),
    time: '08:00',
    duration: 45,
    calories: '',
    notes: '',
    completed: true
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      modality: 'Musculação',
      date: getTodayStr(),
      time: '08:00',
      duration: 45,
      calories: '',
      notes: '',
      completed: true
    });
    setModalOpen(true);
  };

  const openEdit = (w
