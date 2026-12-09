
import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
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
  // Configurações expressivas e posturais mantendo exatamente a mesma capivarinha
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
      default: // neutra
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

  // ID único para evitar colisão de gradientes SVG quando várias mini capivarinhas aparecem juntas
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
          {/* Gradiente 3D Pelagem Caramelo Suave (Corpo e Cabeça) */}
          <radialGradient id={`${uid}_furMain`} cx="40%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#E6B382" />
            <stop offset="52%" stopColor="#C88D55" />
            <stop offset="88%" stopColor="#A66D3B" />
            <stop offset="100%" stopColor="#8C5629" />
          </radialGradient>

          {/* Gradiente 3D Pelagem Mais Clara (Barriguinha e Luzes) */}
          <radialGradient id={`${uid}_furLight`} cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#F5D3AE" />
            <stop offset="65%" stopColor="#DFAA78" />
            <stop offset="100%" stopColor="#BF844E" />
          </radialGradient>

          {/* Gradiente 3D Focinho Marrom Chocolate Característico */}
          <radialGradient id={`${uid}_snout3D`} cx="42%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#9C643C" />
            <stop offset="58%" stopColor="#734322" />
            <stop offset="100%" stopColor="#4F2B13" />
          </radialGradient>

          {/* Gradiente 3D Orelhas Marrom Escuro */}
          <radialGradient id={`${uid}_ear3D`} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#824E2B" />
            <stop offset="70%" stopColor="#593117" />
            <stop offset="100%" stopColor="#3D1F0C" />
          </radialGradient>

          {/* Blush Suave */}
          <radialGradient id={`${uid}_blush`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F9A89B" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#F9A89B" stopOpacity="0" />
          </radialGradient>

          {/* Sombra no Chão */}
          <radialGradient id={`${uid}_groundShadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6E4726" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#6E4726" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* FORMA ORGÂNICA PASTEL ATRÁS DA CAPIVARINHA */}
        {showBackdrop && (
          <path
            d="M160 28 C194 18, 226 38, 234 70 C268 76, 290 108, 280 142 C300 170, 290 212, 258 226 C256 260, 224 286, 188 276 C164 298, 122 294, 106 268 C70 272, 42 242, 52 208 C28 182, 32 140, 62 122 C56 86, 82 56, 118 60 C128 38, 144 32, 160 28 Z"
            fill={blobColor}
            className="transition-colors duration-500"
          />
        )}

        {/* SOMBRA SUAVE DE CONTATO NO CHÃO */}
        <ellipse cx="160" cy="276" rx="74" ry="15" fill={`url(#${uid}_groundShadow)`} />

        {/* CORPO GORDINHO E ARREDONDADO DA CAPIVARA EM 3D */}
        <g transform={expr.bodyTransform} className="transition-transform duration-500">
          <path
            d="M 96 236 C 92 194, 118 172, 160 172 C 202 172, 228 194, 224 236 C 221 266, 198 276, 160 276 C 122 276, 99 266, 96 236 Z"
            fill={`url(#${uid}_furMain)`}
          />
          <ellipse cx="160" cy="236" rx="42" ry="32" fill={`url(#${uid}_furLight)`} opacity="0.65" />

          {/* Patinhas dianteiras arredondadas */}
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

        {/* CABEÇA CARACTERÍSTICA DE CAPIVARA EM 3D */}
        <g transform={expr.headTransform} className="transition-transform duration-500">
          {/* Orelha Esquerda */}
          <g transform={expr.leftEarTransform} className="transition-transform duration-300">
            <ellipse cx="106" cy="96" rx="19" ry="22" transform="rotate(-24 106 96)" fill={`url(#${uid}_ear3D)`} />
            <ellipse cx="108" cy="98" rx="10" ry="13" transform="rotate(-24 108 98)" fill="#A86E44" opacity="0.55" />
          </g>

          {/* Orelha Direita */}
          <g transform={expr.rightEarTransform} className="transition-transform duration-300">
            <ellipse cx="214" cy="96" rx="19" ry="22" transform="rotate(24 214 96)" fill={`url(#${uid}_ear3D)`} />
            <ellipse cx="212" cy="98" rx="10" ry="13" transform="rotate(24 212 98)" fill="#A86E44" opacity="0.55" />
          </g>

          {/* Formato Principal da Cabeça */}
          <path
            d="M 94 146 C 92 104, 118 82, 160 82 C 202 82, 228 104, 226 146 C 224 188, 198 212, 160 212 C 122 212, 96 188, 94 146 Z"
            fill={`url(#${uid}_furMain)`}
          />
          <ellipse cx="160" cy="98" rx="38" ry="12" fill="#F7D8B7" opacity="0.35" />

          {/* Blush nas Bochechas */}
          <ellipse cx="110" cy="166" rx="18" ry="11" fill={`url(#${uid}_blush)`} opacity={expr.blushOpacity} />
          <ellipse cx="210" cy="166" rx="18" ry="11" fill={`url(#${uid}_blush)`} opacity={expr.blushOpacity} />

          {/* Focinho Grande e Arredondado */}
          <path
            d="M 118 164 C 118 143, 136 135, 160 135 C 184 135, 202 143, 202 164 C 202 187, 186 204, 160 204 C 134 204, 118 187, 118 164 Z"
            fill={`url(#${uid}_snout3D)`}
          />
          <ellipse cx="160" cy="145" rx="26" ry="7" fill="#BA8258" opacity="0.45" />

          {/* Narinas Laterais */}
          <ellipse cx="143" cy="156" rx="5.5" ry="3.5" transform="rotate(-22 143 156)" fill="#2E1607" />
          <ellipse cx="177" cy="156" rx="5.5" ry="3.5" transform="rotate(22 177 156)" fill="#2E1607" />

          {/* Linha Central do Focinho */}
          <path d="M 160 163 L 160 186" stroke="#3B1E0B" strokeWidth="2.8" strokeLinecap="round" />

          {/* Pontinhos de Bigode */}
          <g fill="#3B1E0B" opacity="0.65">
            <circle cx="131" cy="170" r="1.6" />
            <circle cx="136" cy="176" r="1.6" />
            <circle cx="189" cy="170" r="1.6" />
            <circle cx="184" cy="176" r="1.6" />
          </g>

          {/* Boca Expressiva */}
          <path
            d={expr.mouth}
            stroke="#3B1E0B"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={expr.mouthFill}
            className="transition-all duration-300"
          />

          {/* Sobrancelhas */}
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

          {/* Olhos Grandes e Expressivos 3D */}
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

          {/* Detalhes visuais das expressões */}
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
  const [passwordInput, setPasswordInput] = useState('');
  const [syncStatus, setSyncStatus] = useState('bloqueado');
  const [activeTab, setActiveTab] = useState('inicio');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const isAuthorized = useMemo(() => isAuthorizedOwner(user), [user]);

  // Estados persistentes de todas as 10 categorias (sempre zerados quando não autorizado)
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

  // Observador estrito de sessão (nunca faz login anônimo automático para dados pessoais)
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

  // Listeners Real-Time do Firestore: só executam para a conta autorizada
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

  const handleEmailSignIn = async (e) => {
    e.preventDefault();
    setAuthError('');
    const normalizedEmail = emailInput.trim().toLowerCase();
    if (normalizedEmail !== ALLOWED_OWNER_EMAIL) {
      setAuthError(`Acesso permitido apenas para ${ALLOWED_OWNER_EMAIL}.`);
      return;
    }
    if (!passwordInput) {
      setAuthError('Informe sua senha para entrar.');
      return;
    }
    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, normalizedEmail, passwordInput);
      setPasswordInput('');
    } catch (err) {
      setAuthError('E-mail ou senha inválidos para a conta autorizada.');
    } finally {
      setAuthBusy(false);
    }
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

  // Tela de bloqueio quando não há sessão ou quando a conta logada não é manuellafacci908@gmail.com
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
                <span>Entrar com Google ({ALLOWED_OWNER_EMAIL})</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#EDE6DC]" />
                <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#9C8F84]">
                  ou e-mail e senha
                </span>
                <div className="flex-grow border-t border-[#EDE6DC]" />
              </div>

              <form onSubmit={handleEmailSignIn} className="space-y-2.5">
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
                <div>
                  <label className="text-[11px] font-bold text-[#5C534A]">Senha</label>
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Digite sua senha"
                    className="w-full mt-1 px-3.5 py-2.5 rounded-2xl bg-[#FAF7F2] text-xs text-[#2D2620] outline-none focus:ring-2 focus:ring-[#F8BBD0]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-2.5 rounded-2xl bg-[#BAE6FD] hover:bg-[#A5DCFC] text-[#0C4A6E] text-xs font-extrabold transition"
                >
                  {authBusy ? 'Verificando...' : 'Desbloquear Atelier Manu'}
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

      {/* TOAST DE CONFIRMAÇÃO */}
      {toastMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#2D2620] text-[#FFFBF5] text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-[#A7F3D0]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* CABEÇALHO SUPERIOR MINIMALISTA */}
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

      {/* CONTEÚDO PRINCIPAL */}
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

      {/* BARRA DE NAVEGAÇÃO INFERIOR MINIMALISTA EM PÍLULA COM A CAPIVARINHA */}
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

      {/* MENU GAVETA LATERAL COM AS 10 CATEGORIAS E CAPIVARINHA */}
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

      {/* MODAL DE BUSCA RÁPIDA GLOBAL */}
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
      {/* TÍTULO CENTRALIZADO E PERGUNTA */}
      <div className="text-center pt-1">
        <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tight text-[#2D2620]">
          MANU
        </h1>
        <p className="text-sm sm:text-base font-medium text-[#7A7067] mt-1">
          Como você está hoje?
        </p>
      </div>

      {/* CAPIVARINHA 3D PROTAGONISTA CENTRALIZADA */}
      <div className="flex flex-col items-center">
        <CapybaraAvatar emotion={selectedEmotion} size={240} showBackdrop={true} />

        {/* SELETOR DAS 6 EMOÇÕES (SEM EMOJIS) */}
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

      {/* CARROSSEL HORIZONTAL DE CARDS DE JOURNAL DIÁRIO */}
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

      {/* HISTÓRICO VISUAL RECENTE DE HUMOR COM A CAPIVARINHA */}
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

      {/* RESUMO GENTIL DO DIA */}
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

      {/* MODAL ESCREVER / EDITAR JOURNAL */}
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

      {/* MODAL HISTÓRICO DO JOURNAL */}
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

  const openEdit = (w) => {
    setEditing(w);
    setForm({
      name: w.name || '',
      modality: w.modality || 'Musculação',
      date: w.date || getTodayStr(),
      time: w.time || '08:00',
      duration: w.duration || 30,
      calories: w.calories || '',
      notes: w.notes || '',
      completed: w.completed !== false
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSave(
      {
        ...form,
        duration: Number(form.duration) || 0,
        calories: form.calories ? Number(form.calories) : null
      },
      editing?.id || null
    );
    setModalOpen(false);
  };

  const last7DaysChart = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
      const totalMin = workouts
        .filter((w) => w.date === iso && w.completed !== false)
        .reduce((acc, cur) => acc + (Number(cur.duration) || 0), 0);
      days.push({
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        value: totalMin,
        color: '#F9A89B'
      });
    }
    return days;
  }, [workouts]);

  const totalMinutes = workouts
    .filter((w) => w.completed !== false)
    .reduce((acc, cur) => acc + (Number(cur.duration) || 0), 0);

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black font-display text-[#2D2620]">Movimento & Treino</h1>
          <p className="text-xs text-[#7A7067]">Acompanhe seu corpo no seu próprio ritmo</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F9A89B] text-[#7C2D12] text-xs font-extrabold shadow-sm active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-3xl bg-[#FFFBF5]">
          <span className="text-xs font-bold text-[#7C2D12]">Sessões registradas</span>
          <p className="text-2xl font-black text-[#2D2620] mt-1">{workouts.length}</p>
        </div>
        <div className="p-4 rounded-3xl bg-[#FFFBF5]">
          <span className="text-xs font-bold text-[#7C2D12]">Tempo acumulado</span>
          <p className="text-2xl font-black text-[#2D2620] mt-1">{totalMinutes} min</p>
        </div>
      </div>

      <div className="p-5 rounded-3xl bg-[#FFFBF5]">
        <h3 className="text-sm font-extrabold text-[#2D2620] mb-1">Minutos em movimento (7 dias)</h3>
        <p className="text-[11px] text-[#8A7E72] mb-3">Calculado a partir dos seus treinos concluídos</p>
        <PastelBarChart
          data={last7DaysChart}
          barColor="#F9A89B"
          unit="m"
          emptyMessage="Registre um treino para visualizar sua frequência aqui."
        />
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-[#2D2620] px-1">Histórico de atividades</h3>
        {workouts.length === 0 ? (
          <div className="p-8 rounded-3xl bg-[#FFFBF5] text-center text-sm text-[#7A7067]">
            Nenhuma atividade física registrada ainda.
          </div>
        ) : (
          [...workouts]
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
            .map((w) => (
              <div key={w.id} className="p-4 rounded-3xl bg-[#FFFBF5] flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => onSave({ completed: !w.completed }, w.id)}
                    className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center transition ${
                      w.completed ? 'bg-[#A7F3D0] text-[#064E3B]' : 'bg-[#FAF7F2] text-[#9C8F84]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-[#2D2620]">{w.name}</span>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#F9A89B]/40 text-[#7C2D12]">
                        {w.modality}
                      </span>
                    </div>
                    <p className="text-xs text-[#7A7067] mt-1">
                      {formatDateBR(w.date)} às {w.time} • {w.duration} min
                      {w.calories ? ` • ~${w.calories} kcal (estimativa)` : ''}
                    </p>
                    {w.notes && <p className="text-xs text-[#5C534A] mt-1.5 bg-[#FAF7F2] p-2 rounded-xl">{w.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(w)} className="p-2 text-[#7A7067] hover:text-[#2D2620]">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => onDelete(w.id)} className="p-2 text-[#7A7067] hover:text-[#D94848]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Treino' : 'Novo Treino'}
        accentColor="#F9A89B"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Nome da atividade</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex: Treino de inferiores, Caminhada no parque..."
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Modalidade</label>
              <select
                value={form.modality}
                onChange={(e) => setForm({ ...form, modality: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              >
                <option>Musculação</option>
                <option>Caminhada / Corrida</option>
                <option>Pilates</option>
                <option>Dança</option>
                <option>Natação</option>
                <option>Bicicleta</option>
                <option>Outro</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Duração (min)</label>
              <input
                type="number"
                min="1"
                required
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Data</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Horário</label>
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-[#5C534A]">
              Estimativa informativa de calorias (opcional)
            </label>
            <input
              type="number"
              value={form.calories}
              onChange={(e) => setForm({ ...form, calories: e.target.value })}
              placeholder="Ex: 220"
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Observações</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Como você se sentiu?"
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold"
          >
            Salvar Treino
          </button>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// SEÇÃO 3: DIETA (EDUCATIVA E INFORMATIVA)
// ============================================================================
function DietSection({ meals, onSave, onDelete }) {
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    mealType: 'Café da manhã',
    date: getTodayStr(),
    time: '08:30',
    foods: '',
    quantity: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
    fiber: '',
    vitaminsMinerals: '',
    isEstimate: true
  });

  const dayMeals = useMemo(
    () => meals.filter((m) => m.date === selectedDate),
    [meals, selectedDate]
  );

  const summary = useMemo(() => {
    return dayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + (Number(m.calories) || 0),
        protein: acc.protein + (Number(m.protein) || 0),
        carbs: acc.carbs + (Number(m.carbs) || 0),
        fats: acc.fats + (Number(m.fats) || 0),
        fiber: acc.fiber + (Number(m.fiber) || 0)
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 }
    );
  }, [dayMeals]);

  const openModal = (mealType = 'Café da manhã', existing = null) => {
    setEditing(existing);
    if (existing) {
      setForm({ ...existing });
    } else {
      setForm({
        mealType,
        date: selectedDate,
        time: '12:00',
        foods: '',
        quantity: '',
        calories: '',
        protein: '',
        carbs: '',
        fats: '',
        fiber: '',
        vitaminsMinerals: '',
        isEstimate: true
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSave(
      {
        ...form,
        calories: Number(form.calories) || 0,
        protein: Number(form.protein) || 0,
        carbs: Number(form.carbs) || 0,
        fats: Number(form.fats) || 0,
        fiber: Number(form.fiber) || 0
      },
      editing?.id || null
    );
    setModalOpen(false);
  };

  const MEAL_GROUPS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar'];

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-black font-display text-[#2D2620]">Diário Alimentar</h1>
          <p className="text-xs text-[#7A7067]">Nutrição educativa, consciente e sem restrições</p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-3.5 py-2 rounded-full bg-[#FFFBF5] text-xs font-bold text-[#2D2620] outline-none"
        />
      </div>

      <div className="p-5 rounded-3xl bg-[#A7F3D0]/55 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#064E3B]">Resumo nutricional do dia</h3>
          <span className="text-[11px] font-semibold text-[#065F46] bg-white/75 px-2.5 py-0.5 rounded-full">
            Informativo
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2 text-center">
          <div className="bg-white/85 rounded-2xl p-2.5">
            <span className="text-[10px] font-bold text-[#6E645B] block">Energia</span>
            <span className="text-sm font-black text-[#2D2620]">{summary.calories}</span>
            <span className="text-[9px] text-[#8A7E72] block">kcal</span>
          </div>
          <div className="bg-white/85 rounded-2xl p-2.5">
            <span className="text-[10px] font-bold text-[#6E645B] block">Proteínas</span>
            <span className="text-sm font-black text-[#2D2620]">{summary.protein}g</span>
          </div>
          <div className="bg-white/85 rounded-2xl p-2.5">
            <span className="text-[10px] font-bold text-[#6E645B] block">Carboid.</span>
            <span className="text-sm font-black text-[#2D2620]">{summary.carbs}g</span>
          </div>
          <div className="bg-white/85 rounded-2xl p-2.5">
            <span className="text-[10px] font-bold text-[#6E645B] block">Gorduras</span>
            <span className="text-sm font-black text-[#2D2620]">{summary.fats}g</span>
          </div>
          <div className="bg-white/85 rounded-2xl p-2.5">
            <span className="text-[10px] font-bold text-[#6E645B] block">Fibras</span>
            <span className="text-sm font-black text-[#2D2620]">{summary.fiber}g</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {MEAL_GROUPS.map((group) => {
          const items = dayMeals.filter((m) => m.mealType === group);
          return (
            <div key={group} className="p-4 rounded-3xl bg-[#FFFBF5] space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-sm text-[#2D2620]">{group}</h4>
                <button
                  onClick={() => openModal(group)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#A7F3D0] text-[#064E3B] text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar</span>
                </button>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-[#9C8F84]">Nenhum registro nesta refeição.</p>
              ) : (
                <div className="space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="p-3 rounded-2xl bg-[#FAF7F2] flex justify-between items-start gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-[#2D2620]">{item.foods}</span>
                          {item.quantity && (
                            <span className="text-[11px] text-[#6E645B]">({item.quantity})</span>
                          )}
                          <span className="text-[10px] text-[#8A7E72]">{item.time}</span>
                        </div>
                        <p className="text-[11px] text-[#5C534A] mt-1">
                          {item.calories} kcal • P: {item.protein}g • C: {item.carbs}g • G: {item.fats}g • Fibras: {item.fiber}g
                          {item.isEstimate && (
                            <span className="ml-1.5 px-2 py-0.5 rounded-full bg-[#FDE68A] text-[#78350F] text-[10px] font-semibold">
                              Valores estimados
                            </span>
                          )}
                        </p>
                        {item.vitaminsMinerals && (
                          <p className="text-[11px] text-[#065F46] mt-1">
                            Micronutrientes: {item.vitaminsMinerals}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => openModal(group, item)} className="p-1.5 text-[#7A7067]">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => onDelete(item.id)} className="p-1.5 text-[#7A7067] hover:text-[#D94848]">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Refeição' : `Registrar ${form.mealType}`}
        accentColor="#A7F3D0"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Refeição</label>
              <select
                value={form.mealType}
                onChange={(e) => setForm({ ...form, mealType: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              >
                {MEAL_GROUPS.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Horário</label>
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Alimentos</label>
            <input
              type="text"
              required
              value={form.foods}
              onChange={(e) => setForm({ ...form, foods: e.target.value })}
              placeholder="Ex: Pão integral, ovos mexidos e mamão"
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Quantidades</label>
            <input
              type="text"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              placeholder="Ex: 2 fatias, 2 unidades, 1 fatia média"
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[11px] font-bold text-[#5C534A]">Calorias (kcal)</label>
              <input
                type="number"
                value={form.calories}
                onChange={(e) => setForm({ ...form, calories: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#5C534A]">Proteínas (g)</label>
              <input
                type="number"
                value={form.protein}
                onChange={(e) => setForm({ ...form, protein: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#5C534A]">Carboidratos (g)</label>
              <input
                type="number"
                value={form.carbs}
                onChange={(e) => setForm({ ...form, carbs: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#5C534A]">Gorduras (g)</label>
              <input
                type="number"
                value={form.fats}
                onChange={(e) => setForm({ ...form, fats: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#5C534A]">Fibras (g)</label>
              <input
                type="number"
                value={form.fiber}
                onChange={(e) => setForm({ ...form, fiber: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Vitaminas e Minerais presentes</label>
            <input
              type="text"
              value={form.vitaminsMinerals}
              onChange={(e) => setForm({ ...form, vitaminsMinerals: e.target.value })}
              placeholder="Ex: Vitamina A, C, Ferro, Potássio"
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#5C534A]">
            <input
              type="checkbox"
              checked={form.isEstimate}
              onChange={(e) => setForm({ ...form, isEstimate: e.target.checked })}
              className="rounded"
            />
            <span>Sinalizar valores nutricionais como estimativa aproximada</span>
          </label>
          <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
            Salvar Refeição
          </button>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// SEÇÃO 4: RASTREADORES (MEDICAMENTOS, SONO E YOGA)
// ============================================================================
function TrackersSection({
  medications,
  medLogs,
  sleepLogs,
  yogaLogs,
  onSaveRecord,
  onDeleteRecord
}) {
  const [subTab, setSubTab] = useState('medicamentos');
  const todayStr = getTodayStr();

  const [medModal, setMedModal] = useState(false);
  const [medForm, setMedForm] = useState({ name: '', dosage: '', time: '08:00', notes: '' });

  const [sleepModal, setSleepModal] = useState(false);
  const [sleepForm, setSleepForm] = useState({
    date: todayStr,
    bedTime: '23:00',
    wakeTime: '07:00',
    notes: ''
  });

  const [yogaLevel, setYogaLevel] = useState('Todos');
  const [yogaDuration, setYogaDuration] = useState('Todos');
  const [activePractice, setActivePractice] = useState(null);

  const calcSleepHours = (bed, wake) => {
    const [bh, bm] = bed.split(':').map(Number);
    const [wh, wm] = wake.split(':').map(Number);
    let diff = wh * 60 + wm - (bh * 60 + bm);
    if (diff <= 0) diff += 24 * 60;
    return Number((diff / 60).toFixed(1));
  };

  const toggleMedTakenToday = async (med) => {
    const existing = medLogs.find((l) => l.medId === med.id && l.date === todayStr);
    if (existing) {
      await onDeleteRecord('med_logs', existing.id);
    } else {
      await onSaveRecord('med_logs', {
        medId: med.id,
        medName: med.name,
        dosage: med.dosage,
        date: todayStr,
        takenAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      });
    }
  };

  const sleepChartData = useMemo(() => {
    return [...sleepLogs]
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .slice(-7)
      .map((s) => ({
        label: s.date ? s.date.slice(5).replace('-', '/') : '',
        value: s.hours || 0,
        color: '#BAE6FD'
      }));
  }, [sleepLogs]);

  const filteredYoga = YOGA_PRACTICES.filter((p) => {
    if (yogaLevel !== 'Todos' && p.level !== yogaLevel) return false;
    if (yogaDuration !== 'Todos' && p.duration !== Number(yogaDuration)) return false;
    return true;
  });

  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-black font-display text-[#2D2620]">Rastreadores de Saúde</h1>
        <p className="text-xs text-[#7A7067]">Cuidado diário com medicamentos, sono e yoga</p>
      </div>

      <div className="flex gap-2 bg-[#FFFBF5] p-1.5 rounded-full">
        {[
          { id: 'medicamentos', label: 'Medicamentos' },
          { id: 'sono', label: 'Sono' },
          { id: 'yoga', label: 'Yoga' }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`flex-1 py-2 rounded-full text-xs font-extrabold transition ${
              subTab === t.id ? 'bg-[#BAE6FD] text-[#0C4A6E]' : 'text-[#6E645B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'medicamentos' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#6E645B]">
              Controle pessoal conforme prescrição informada por você.
            </p>
            <button
              onClick={() => setMedModal(true)}
              className="flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#BAE6FD] text-[#0C4A6E] text-xs font-extrabold"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar</span>
            </button>
          </div>

          {medications.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[#FFFBF5] text-center text-sm text-[#7A7067]">
              Nenhum medicamento cadastrado.
            </div>
          ) : (
            <div className="space-y-2.5">
              {medications.map((med) => {
                const takenLog = medLogs.find((l) => l.medId === med.id && l.date === todayStr);
                return (
                  <div key={med.id} className="p-4 rounded-3xl bg-[#FFFBF5] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleMedTakenToday(med)}
                        className={`w-9 h-9 rounded-2xl flex items-center justify-center transition ${
                          takenLog ? 'bg-[#A7F3D0] text-[#064E3B]' : 'bg-[#FAF7F2] text-[#8A7E72]'
                        }`}
                      >
                        <Check className="w-5 h-5" />
                      </button>
                      <div>
                        <p className="font-extrabold text-sm text-[#2D2620]">{med.name}</p>
                        <p className="text-xs text-[#6E645B]">
                          Dosagem informada: {med.dosage} • Horário: {med.time}
                        </p>
                        {takenLog && (
                          <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#A7F3D0] text-[#064E3B]">
                            Tomado hoje às {takenLog.takenAt}
                          </span>
                        )}
                        {med.notes && <p className="text-[11px] text-[#8A7E72] mt-1">{med.notes}</p>}
                      </div>
                    </div>
                    <button
                      onClick={() => onDeleteRecord('medications', med.id)}
                      className="p-2 text-[#9C8F84] hover:text-[#D94848]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {medLogs.length > 0 && (
            <div className="p-4 rounded-3xl bg-[#FFFBF5] space-y-2">
              <h4 className="text-xs font-extrabold text-[#2D2620]">Histórico recente de registros</h4>
              {[...medLogs]
                .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                .slice(0, 6)
                .map((log) => (
                  <div key={log.id} className="flex justify-between text-xs text-[#5C534A] py-1 border-b border-[#FAF7F2]">
                    <span>{log.medName} ({log.dosage})</span>
                    <span>{formatDateBR(log.date)} • {log.takenAt}</span>
                  </div>
                ))}
            </div>
          )}

          <Modal
            isOpen={medModal}
            onClose={() => setMedModal(false)}
            title="Cadastrar Medicamento"
            accentColor="#BAE6FD"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onSaveRecord('medications', medForm);
                setMedForm({ name: '', dosage: '', time: '08:00', notes: '' });
                setMedModal(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Nome do medicamento</label>
                <input
                  type="text"
                  required
                  value={medForm.name}
                  onChange={(e) => setMedForm({ ...medForm, name: e.target.value })}
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Dosagem informada</label>
                  <input
                    type="text"
                    required
                    value={medForm.dosage}
                    onChange={(e) => setMedForm({ ...medForm, dosage: e.target.value })}
                    placeholder="Ex: 500mg, 1 comprimido"
                    className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Horário</label>
                  <input
                    type="time"
                    required
                    value={medForm.time}
                    onChange={(e) => setMedForm({ ...medForm, time: e.target.value })}
                    className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Observações</label>
                <input
                  type="text"
                  value={medForm.notes}
                  onChange={(e) => setMedForm({ ...medForm, notes: e.target.value })}
                  placeholder="Ex: Tomar após o café da manhã"
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
                Salvar Medicamento
              </button>
            </form>
          </Modal>
        </div>
      )}

      {subTab === 'sono' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#2D2620]">Qualidade & Duração do Sono</h3>
            <button
              onClick={() => setSleepModal(true)}
              className="flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#BAE6FD] text-[#0C4A6E] text-xs font-extrabold"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar noite</span>
            </button>
          </div>

          <div className="p-5 rounded-3xl bg-[#FFFBF5]">
            <h4 className="text-xs font-bold text-[#6E645B] mb-2">Horas dormidas (registros recentes)</h4>
            <PastelBarChart
              data={sleepChartData}
              barColor="#BAE6FD"
              unit="h"
              emptyMessage="Registre seus horários de sono para acompanhar sua evolução."
            />
          </div>

          <div className="space-y-2.5">
            {[...sleepLogs]
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
              .map((s) => (
                <div key={s.id} className="p-4 rounded-3xl bg-[#FFFBF5] flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-[#2D2620]">{s.hours}h dormidas</span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#0C4A6E] font-bold">
                        {formatDateBR(s.date)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E645B] mt-1">
                      Dormiu às {s.bedTime} • Acordou às {s.wakeTime}
                    </p>
                    {s.notes && <p className="text-xs text-[#5C534A] mt-1">{s.notes}</p>}
                  </div>
                  <button
                    onClick={() => onDeleteRecord('sleep_logs', s.id)}
                    className="p-2 text-[#9C8F84] hover:text-[#D94848]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
          </div>

          <Modal
            isOpen={sleepModal}
            onClose={() => setSleepModal(false)}
            title="Registrar Sono"
            accentColor="#BAE6FD"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const hours = calcSleepHours(sleepForm.bedTime, sleepForm.wakeTime);
                await onSaveRecord('sleep_logs', { ...sleepForm, hours });
                setSleepModal(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Data ao acordar</label>
                <input
                  type="date"
                  required
                  value={sleepForm.date}
                  onChange={(e) => setSleepForm({ ...sleepForm, date: e.target.value })}
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Horário de dormir</label>
                  <input
                    type="time"
                    required
                    value={sleepForm.bedTime}
                    onChange={(e) => setSleepForm({ ...sleepForm, bedTime: e.target.value })}
                    className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Horário de acordar</label>
                  <input
                    type="time"
                    required
                    value={sleepForm.wakeTime}
                    onChange={(e) => setSleepForm({ ...sleepForm, wakeTime: e.target.value })}
                    className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
              </div>
              <p className="text-xs font-bold text-[#0C4A6E] bg-[#E0F2FE] px-3 py-2 rounded-xl">
                Duração calculada: {calcSleepHours(sleepForm.bedTime, sleepForm.wakeTime)} horas
              </p>
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Observações sobre o descanso</label>
                <input
                  type="text"
                  value={sleepForm.notes}
                  onChange={(e) => setSleepForm({ ...sleepForm, notes: e.target.value })}
                  placeholder="Ex: Acordei disposta, tive sonhos vívidos..."
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
                Salvar Registro de Sono
              </button>
            </form>
          </Modal>
        </div>
      )}

      {subTab === 'yoga' && (
        <div className="space-y-4">
          <div className="p-4 rounded-3xl bg-[#FFFBF5] space-y-3">
            <h3 className="text-sm font-extrabold text-[#2D2620]">Práticas guiadas personalizadas</h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-[#6E645B]">Nível</label>
                <select
                  value={yogaLevel}
                  onChange={(e) => setYogaLevel(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-xs font-bold outline-none"
                >
                  <option>Todos</option>
                  <option>Iniciante</option>
                  <option>Intermediário</option>
                  <option>Avançado</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#6E645B]">Duração</label>
                <select
                  value={yogaDuration}
                  onChange={(e) => setYogaDuration(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-xs font-bold outline-none"
                >
                  <option value="Todos">Todas</option>
                  <option value="10">10 min</option>
                  <option value="20">20 min</option>
                  <option value="30">30 min</option>
                  <option value="45">45 min</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filteredYoga.map((p) => (
              <div
                key={p.id}
                className="p-5 rounded-3xl space-y-2"
                style={{ backgroundColor: `${p.color}66` }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-white/80 text-[#2D2620]">
                    {p.level} • {p.duration} min
                  </span>
                </div>
                <h4 className="font-extrabold text-base text-[#2D2620]">{p.title}</h4>
                <p className="text-xs text-[#5C534A]">{p.focus}</p>
                <button
                  onClick={() => setActivePractice(p)}
                  className="mt-2 px-4 py-2.5 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold"
                >
                  Abrir sequência passo a passo
                </button>
              </div>
            ))}
          </div>

          {yogaLogs.length > 0 && (
            <div className="p-4 rounded-3xl bg-[#FFFBF5] space-y-2">
              <h4 className="text-xs font-extrabold text-[#2D2620]">Práticas concluídas ({yogaLogs.length})</h4>
              {[...yogaLogs]
                .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                .map((log) => (
                  <div key={log.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[#FAF7F2]">
                    <div>
                      <span className="font-bold text-[#2D2620]">{log.title}</span>
                      <span className="text-[#7A7067] ml-2">({log.duration} min • {formatDateBR(log.date)})</span>
                    </div>
                    <button
                      onClick={() => onDeleteRecord('yoga_logs', log.id)}
                      className="text-[#9C8F84] hover:text-[#D94848]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          )}

          <Modal
            isOpen={Boolean(activePractice)}
            onClose={() => setActivePractice(null)}
            title={activePractice?.title || 'Prática de Yoga'}
            subtitle={activePractice ? `${activePractice.level} • ${activePractice.duration} minutos` : ''}
            accentColor={activePractice?.color || '#DDD6FE'}
          >
            {activePractice && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  {activePractice.steps.map((step, idx) => (
                    <div key={idx} className="p-3.5 rounded-2xl bg-[#FAF7F2]">
                      <div className="flex justify-between items-center">
                        <span className="font-extrabold text-xs text-[#2D2620]">
                          {idx + 1}. {step.pose}
                        </span>
                        <span className="text-[11px] font-bold text-[#6E645B]">{step.time}</span>
                      </div>
                      <p className="text-xs text-[#4A423B] mt-1 leading-relaxed">{step.desc}</p>
                    </div>
                  ))}
                </div>
                <button
                  onClick={async () => {
                    await onSaveRecord('yoga_logs', {
                      title: activePractice.title,
                      level: activePractice.level,
                      duration: activePractice.duration,
                      date: todayStr
                    });
                    setActivePractice(null);
                  }}
                  className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold"
                >
                  Concluir e registrar prática hoje
                </button>
              </div>
            )}
          </Modal>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SEÇÃO 5: ESTUDOS (CRONOGRAMA, HORAS DE ESTUDO E LEITURA DE JORNAL)
// ============================================================================
function StudiesSection({
  subjects,
  studySessions,
  newspaperLogs,
  studyGoalHours,
  onUpdateGoal,
  onSaveRecord,
  onDeleteRecord
}) {
  const [subTab, setSubTab] = useState('rastreador');
  const todayStr = getTodayStr();

  const [subjModal, setSubjModal] = useState(false);
  const [subjForm, setSubjForm] = useState({
    name: '',
    color: '#FDE68A',
    dayOfWeek: 'Segunda',
    startTime: '14:00',
    plannedMinutes: 90
  });

  const [sessionModal, setSessionModal] = useState(false);
  const [sessionForm, setSessionForm] = useState({
    subjectName: '',
    date: todayStr,
    durationMinutes: 60,
    notes: ''
  });

  const [newsModal, setNewsModal] = useState(false);
  const [newsForm, setNewsForm] = useState({
    date: todayStr,
    outlet: '',
    readCompleted: true,
    headlines: '',
    notes: ''
  });

  const todayMinutes = studySessions
    .filter((s) => s.date === todayStr)
    .reduce((acc, cur) => acc + (Number(cur.durationMinutes) || 0), 0);
  const todayHours = Number((todayMinutes / 60).toFixed(1));
  const goalPct = Math.min(Math.round((todayHours / (studyGoalHours || 3)) * 100), 100);

  const last7DaysStudyChart = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
      const mins = studySessions
        .filter((s) => s.date === iso)
        .reduce((acc, cur) => acc + (Number(cur.durationMinutes) || 0), 0);
      arr.push({
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        value: Number((mins / 60).toFixed(1)),
        color: '#FBBF24'
      });
    }
    return arr;
  }, [studySessions]);

  const WEEK_DAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const SUBJECT_COLORS = ['#FDE68A', '#F8BBD0', '#BAE6FD', '#A7F3D0', '#DDD6FE', '#F9A89B'];

  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-black font-display text-[#2D2620]">Estudos & Leitura</h1>
        <p className="text-xs text-[#7A7067]">Organização acadêmica, foco diário e atualidades</p>
      </div>

      <div className="flex gap-1.5 bg-[#FFFBF5] p-1.5 rounded-full">
        {[
          { id: 'rastreador', label: 'Horas de Estudo' },
          { id: 'cronograma', label: 'Cronograma' },
          { id: 'jornal', label: 'Leitura de Jornal' }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`flex-1 py-2 rounded-full text-xs font-extrabold transition ${
              subTab === t.id ? 'bg-[#FDE68A] text-[#78350F]' : 'text-[#6E645B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'rastreador' && (
        <div className="space-y-4">
          <div className="p-5 rounded-3xl bg-[#FDE68A]/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <CapybaraAvatar
                  emotion={goalPct >= 100 ? 'animada' : 'concentrada'}
                  size={56}
                  showBackdrop={false}
                />
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#78350F]">
                    Meta de referência (Seg a Sex)
                  </span>
                  <h3 className="text-xl font-black text-[#2D2620] mt-0.5">
                    {todayHours}h / {studyGoalHours}h hoje
                  </h3>
                </div>
              </div>
              <div className="flex items-center gap-1.5 bg-white/85 px-3 py-1.5 rounded-full">
                <span className="text-[11px] font-bold text-[#78350F]">Meta:</span>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="14"
                  value={studyGoalHours}
                  onChange={(e) => onUpdateGoal(Number(e.target.value) || 3)}
                  className="w-10 text-center text-xs font-black bg-transparent outline-none"
                />
                <span className="text-[11px] font-bold text-[#78350F]">h</span>
              </div>
            </div>

            <div className="w-full h-3 bg-white/75 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D97706] rounded-full transition-all duration-500"
                style={{ width: `${goalPct}%` }}
              />
            </div>

            <button
              onClick={() => {
                setSessionForm({
                  subjectName: subjects[0]?.name || '',
                  date: todayStr,
                  durationMinutes: 60,
                  notes: ''
                });
                setSessionModal(true);
              }}
              className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold"
            >
              + Registrar sessão de estudo
            </button>
          </div>

          <div className="p-5 rounded-3xl bg-[#FFFBF5]">
            <h4 className="text-xs font-extrabold text-[#2D2620] mb-2">Horas estudadas (últimos 7 dias)</h4>
            <PastelBarChart
              data={last7DaysStudyChart}
              barColor="#FBBF24"
              unit="h"
              emptyMessage="Registre suas sessões de estudo para acompanhar o gráfico semanal."
            />
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold text-[#2D2620] px-1">Sessões registradas</h4>
            {studySessions.length === 0 ? (
              <div className="p-6 rounded-3xl bg-[#FFFBF5] text-center text-xs text-[#7A7067]">
                Nenhuma sessão de estudo registrada ainda.
              </div>
            ) : (
              [...studySessions]
                .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                .map((s) => (
                  <div key={s.id} className="p-4 rounded-3xl bg-[#FFFBF5] flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-[#2D2620]">{s.subjectName}</span>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FDE68A] text-[#78350F]">
                          {s.durationMinutes} min ({(s.durationMinutes / 60).toFixed(1)}h)
                        </span>
                      </div>
                      <p className="text-[11px] text-[#7A7067] mt-1">{formatDateBR(s.date)}</p>
                      {s.notes && <p className="text-xs text-[#5C534A] mt-1">{s.notes}</p>}
                    </div>
                    <button
                      onClick={() => onDeleteRecord('study_sessions', s.id)}
                      className="p-1.5 text-[#9C8F84] hover:text-[#D94848]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
            )}
          </div>

          <Modal
            isOpen={sessionModal}
            onClose={() => setSessionModal(false)}
            title="Registrar Estudo"
            accentColor="#FDE68A"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onSaveRecord('study_sessions', {
                  ...sessionForm,
                  durationMinutes: Number(sessionForm.durationMinutes) || 0
                });
                setSessionModal(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Matéria</label>
                <input
                  type="text"
                  required
                  list="subjects-list"
                  value={sessionForm.subjectName}
                  onChange={(e) => setSessionForm({ ...sessionForm, subjectName: e.target.value })}
                  placeholder="Ex: Redação, Matemática, Biologia..."
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
                <datalist id="subjects-list">
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.name} />
                  ))}
                </datalist>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Data</label>
                  <input
                    type="date"
                    required
                    value={sessionForm.date}
                    onChange={(e) => setSessionForm({ ...sessionForm, date: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Duração (minutos)</label>
                  <input
                    type="number"
                    min="5"
                    required
                    value={sessionForm.durationMinutes}
                    onChange={(e) => setSessionForm({ ...sessionForm, durationMinutes: e.target.value })}
                    className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Observações / Conteúdo estudado</label>
                <textarea
                  rows={2}
                  value={sessionForm.notes}
                  onChange={(e) => setSessionForm({ ...sessionForm, notes: e.target.value })}
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
                Salvar Sessão
              </button>
            </form>
          </Modal>
        </div>
      )}

      {subTab === 'cronograma' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#2D2620]">Grade Semanal de Matérias</h3>
            <button
              onClick={() => setSubjModal(true)}
              className="flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#FDE68A] text-[#78350F] text-xs font-extrabold"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar matéria</span>
            </button>
          </div>

          <div className="space-y-3">
            {WEEK_DAYS.map((day) => {
              const daySubjects = subjects
                .filter((s) => s.dayOfWeek === day)
                .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
              return (
                <div key={day} className="p-4 rounded-3xl bg-[#FFFBF5] space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6E645B]">{day}</h4>
                  {daySubjects.length === 0 ? (
                    <p className="text-xs text-[#A89E94]">Livre</p>
                  ) : (
                    <div className="space-y-2">
                      {daySubjects.map((sub) => (
                        <div
                          key={sub.id}
                          className="p-3 rounded-2xl flex items-center justify-between"
                          style={{ backgroundColor: `${sub.color}88` }}
                        >
                          <div>
                            <p className="font-extrabold text-sm text-[#2D2620]">{sub.name}</p>
                            <p className="text-xs text-[#4A423B]">
                              {sub.startTime} • {sub.plannedMinutes} min previstos
                            </p>
                          </div>
                          <button
                            onClick={() => onDeleteRecord('subjects', sub.id)}
                            className="p-1.5 text-[#5C534A] hover:text-[#D94848]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <Modal
            isOpen={subjModal}
            onClose={() => setSubjModal(false)}
            title="Adicionar ao Cronograma"
            accentColor="#FDE68A"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onSaveRecord('subjects', subjForm);
                setSubjModal(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Nome da matéria</label>
                <input
                  type="text"
                  required
                  value={subjForm.name}
                  onChange={(e) => setSubjForm({ ...subjForm, name: e.target.value })}
                  placeholder="Ex: História, Literatura, Química..."
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Dia da semana</label>
                  <select
                    value={subjForm.dayOfWeek}
                    onChange={(e) => setSubjForm({ ...subjForm, dayOfWeek: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  >
                    {WEEK_DAYS.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Horário</label>
                  <input
                    type="time"
                    value={subjForm.startTime}
                    onChange={(e) => setSubjForm({ ...subjForm, startTime: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Duração prevista (minutos)</label>
                <input
                  type="number"
                  min="15"
                  value={subjForm.plannedMinutes}
                  onChange={(e) => setSubjForm({ ...subjForm, plannedMinutes: Number(e.target.value) })}
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5C534A] block mb-1.5">Cor da matéria</label>
                <div className="flex gap-2">
                  {SUBJECT_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setSubjForm({ ...subjForm, color: c })}
                      className={`w-8 h-8 rounded-full transition ${
                        subjForm.color === c ? 'ring-2 ring-[#2D2620] scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
                Salvar no Cronograma
              </button>
            </form>
          </Modal>
        </div>
      )}

      {subTab === 'jornal' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#2D2620]">Leitura Diária de Jornais</h3>
              <p className="text-[11px] text-[#7A7067]">Repertório sociocultural e pensamento crítico</p>
            </div>
            <button
              onClick={() => setNewsModal(true)}
              className="flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#BAE6FD] text-[#0C4A6E] text-xs font-extrabold"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar leitura</span>
            </button>
          </div>

          {newspaperLogs.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[#FFFBF5] text-center text-sm text-[#7A7067]">
              Nenhuma leitura de jornal registrada ainda.
            </div>
          ) : (
            <div className="space-y-3">
              {[...newspaperLogs]
                .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                .map((n) => (
                  <div key={n.id} className="p-4 rounded-3xl bg-[#FFFBF5] space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#BAE6FD] text-[#0C4A6E] text-[11px] font-bold">
                          {formatDateBR(n.date)}
                        </span>
                        <span className="font-extrabold text-sm text-[#2D2620]">{n.outlet}</span>
                      </div>
                      <button
                        onClick={() => onDeleteRecord('newspaper_logs', n.id)}
                        className="text-[#9C8F84] hover:text-[#D94848]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {n.headlines && (
                      <p className="text-xs font-semibold text-[#3D352E]">
                        Principais notícias: {n.headlines}
                      </p>
                    )}
                    {n.notes && (
                      <p className="text-xs text-[#5C534A] bg-[#FAF7F2] p-3 rounded-2xl">{n.notes}</p>
                    )}
                  </div>
                ))}
            </div>
          )}

          <Modal
            isOpen={newsModal}
            onClose={() => setNewsModal(false)}
            title="Registrar Leitura de Jornal"
            accentColor="#BAE6FD"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onSaveRecord('newspaper_logs', newsForm);
                setNewsForm({ date: todayStr, outlet: '', readCompleted: true, headlines: '', notes: '' });
                setNewsModal(false);
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Data</label>
                  <input
                    type="date"
                    required
                    value={newsForm.date}
                    onChange={(e) => setNewsForm({ ...newsForm, date: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Jornal ou Veículo</label>
                  <input
                    type="text"
                    required
                    value={newsForm.outlet}
                    onChange={(e) => setNewsForm({ ...newsForm, outlet: e.target.value })}
                    placeholder="Ex: Nexo, Folha, Estadão, BBC"
                    className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Principais notícias lidas</label>
                <textarea
                  rows={2}
                  required
                  value={newsForm.headlines}
                  onChange={(e) => setNewsForm({ ...newsForm, headlines: e.target.value })}
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Anotações pessoais / conexões</label>
                <textarea
                  rows={2}
                  value={newsForm.notes}
                  onChange={(e) => setNewsForm({ ...newsForm, notes: e.target.value })}
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
                Salvar Leitura
              </button>
            </form>
          </Modal>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SEÇÃO 6: CONSUMIDOS (BIBLIOTECA CRIATIVA + FAVORITOS DA SEMANA)
// ============================================================================
function ConsumedSection({ items, categories, onAddCategory, onSave, onDelete }) {
  const [selectedCat, setSelectedCat] = useState('Todas');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [newCatInput, setNewCatInput] = useState('');
  const [form, setForm] = useState({
    title: '',
    category: categories[0] || 'Livros',
    notes: '',
    isWeeklyFavorite: false,
    date: getTodayStr()
  });

  const weeklyFavorites = useMemo(() => items.filter((i) => i.isWeeklyFavorite), [items]);

  const filteredItems = useMemo(() => {
    return items.filter((i) => {
      if (selectedCat !== 'Todas' && i.category !== selectedCat) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (i.title || '').toLowerCase().includes(q) ||
          (i.notes || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, selectedCat, search]);

  const openNew = () => {
    setEditing(null);
    setForm({
      title: '',
      category: categories[0] || 'Livros',
      notes: '',
      isWeeklyFavorite: false,
      date: getTodayStr()
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black font-display text-[#2D2620]">Consumidos & Ideias</h1>
          <p className="text-xs text-[#7A7067]">Sua curadoria pessoal de cultura e aprendizado</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-1 px-4 py-2.5 rounded-full bg-[#DDD6FE] text-[#4C1D95] text-xs font-extrabold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Adicionar</span>
        </button>
      </div>

      {/* ÁREA ESPECIAL: FAVORITOS DA SEMANA */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-[#FDE68A]/80 via-[#FFFBF5] to-[#F8BBD0]/60 space-y-3">
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-[#D97706] fill-[#FBBF24]" />
          <h3 className="text-sm font-extrabold text-[#2D2620]">Favoritos da semana</h3>
        </div>
        {weeklyFavorites.length === 0 ? (
          <p className="text-xs text-[#6E645B]">
            Toque na estrela de qualquer livro, filme, podcast ou ideia para destacar aqui.
          </p>
        ) : (
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {weeklyFavorites.map((fav) => (
              <div key={fav.id} className="shrink-0 w-52 p-3.5 rounded-2xl bg-white/90 shadow-sm">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DDD6FE] text-[#4C1D95]">
                  {fav.category}
                </span>
                <p className="font-extrabold text-xs text-[#2D2620] mt-1.5 line-clamp-1">{fav.title}</p>
                {fav.notes && <p className="text-[11px] text-[#6E645B] line-clamp-2 mt-1">{fav.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar títulos ou anotações..."
          className="w-full px-4 py-2.5 rounded-2xl bg-[#FFFBF5] text-xs outline-none"
        />

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {['Todas', ...categories].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                selectedCat === cat ? 'bg-[#2D2620] text-white' : 'bg-[#FFFBF5] text-[#5C534A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filteredItems.length === 0 ? (
          <div className="p-8 rounded-3xl bg-[#FFFBF5] text-center text-xs text-[#7A7067]">
            Nenhum item encontrado nesta categoria.
          </div>
        ) : (
          [...filteredItems]
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .map((item) => (
              <div key={item.id} className="p-4 rounded-3xl bg-[#FFFBF5] flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#DDD6FE] text-[#4C1D95]">
                      {item.category}
                    </span>
                    <span className="text-[11px] text-[#8A7E72]">{formatDateBR(item.date)}</span>
                  </div>
                  <h4 className="font-extrabold text-sm text-[#2D2620]">{item.title}</h4>
                  {item.notes && <p className="text-xs text-[#5C534A] leading-relaxed">{item.notes}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onSave({ isWeeklyFavorite: !item.isWeeklyFavorite }, item.id)}
                    className="p-1.5"
                    title="Favorito da semana"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        item.isWeeklyFavorite ? 'text-[#D97706] fill-[#FBBF24]' : 'text-[#B8AFA6]'
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => {
                      setEditing(item);
                      setForm({ ...item });
                      setModalOpen(true);
                    }}
                    className="p-1.5 text-[#7A7067]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => onDelete(item.id)} className="p-1.5 text-[#7A7067] hover:text-[#D94848]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Item' : 'Novo Registro Cultural'}
        accentColor="#DDD6FE"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSave(form, editing?.id || null);
            setModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Título / Assunto</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Categoria</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            >
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newCatInput}
              onChange={(e) => setNewCatInput(e.target.value)}
              placeholder="Criar nova categoria..."
              className="flex-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-xs outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (newCatInput.trim()) {
                  onAddCategory(newCatInput.trim());
                  setForm({ ...form, category: newCatInput.trim() });
                  setNewCatInput('');
                }
              }}
              className="px-3 py-2 rounded-2xl bg-[#DDD6FE] text-[#4C1D95] text-xs font-bold"
            >
              + Criar
            </button>
          </div>
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Comentários e reflexões</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-[#4C1D95]">
            <input
              type="checkbox"
              checked={form.isWeeklyFavorite}
              onChange={(e) => setForm({ ...form, isWeeklyFavorite: e.target.checked })}
            />
            <span>Destacar em “Favoritos da semana”</span>
          </label>
          <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
            Salvar na Biblioteca
          </button>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// SEÇÃO 7: FINANÇAS (SEM DUPLA CONTAGEM + CAIXINHAS)
// ============================================================================
function FinanceSection({
  items,
  expenseCategories,
  savingsCategories,
  onAddCategory,
  onSave,
  onDelete
}) {
  const [monthFilter, setMonthFilter] = useState(getTodayStr().slice(0, 7));
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [newCatName, setNewCatName] = useState('');
  const [form, setForm] = useState({
    type: 'gasto',
    description: '',
    amount: '',
    category: expenseCategories[0] || 'Alimentação',
    date: getTodayStr()
  });

  const filteredItems = useMemo(() => {
    if (monthFilter === 'todos') return items;
    return items.filter((i) => (i.date || '').startsWith(monthFilter));
  }, [items, monthFilter]);

  // Saldo Disponível = Total Recebido - Total Gasto - Total Guardado
  const totals = useMemo(() => {
    let received = 0;
    let spent = 0;
    let saved = 0;
    const savedByBox = {};
    savingsCategories.forEach((c) => (savedByBox[c] = 0));

    filteredItems.forEach((item) => {
      const val = Number(item.amount) || 0;
      if (item.type === 'entrada') received += val;
      else if (item.type === 'gasto') spent += val;
      else if (item.type === 'guardado') {
        saved += val;
        savedByBox[item.category] = (savedByBox[item.category] || 0) + val;
      }
    });

    const available = received - spent - saved;
    return { received, spent, saved, available, savedByBox };
  }, [filteredItems, savingsCategories]);

  const formatBRL = (v) =>
    Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const openNew = (type = 'gasto') => {
    setEditing(null);
    setForm({
      type,
      description: '',
      amount: '',
      category:
        type === 'entrada'
          ? 'Recebido'
          : type === 'guardado'
          ? savingsCategories[0] || 'Futuro'
          : expenseCategories[0] || 'Alimentação',
      date: getTodayStr()
    });
    setModalOpen(true);
  };

  const expenseChartData = useMemo(() => {
    const map = {};
    filteredItems
      .filter((i) => i.type === 'gasto')
      .forEach((i) => {
        map[i.category] = (map[i.category] || 0) + (Number(i.amount) || 0);
      });
    return Object.entries(map).map(([label, value]) => ({
      label,
      value: Math.round(value),
      color: '#F9A89B'
    }));
  }, [filteredItems]);

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-black font-display text-[#2D2620]">Finanças Pessoais</h1>
          <p className="text-xs text-[#7A7067]">Controle claro entre saldo disponível e reservas</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={monthFilter === 'todos' ? '' : monthFilter}
            onChange={(e) => setMonthFilter(e.target.value || 'todos')}
            className="px-3 py-2 rounded-full bg-[#FFFBF5] text-xs font-bold outline-none"
          />
          <button
            onClick={() => setMonthFilter('todos')}
            className={`px-3 py-2 rounded-full text-xs font-bold ${
              monthFilter === 'todos' ? 'bg-[#2D2620] text-white' : 'bg-[#FFFBF5] text-[#6E645B]'
            }`}
          >
            Tudo
          </button>
        </div>
      </div>

      <div className="p-5 rounded-3xl bg-[#A7F3D0]/65 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[#065F46]">Saldo disponível para gastar</span>
            <p className="text-3xl font-black text-[#2D2620] mt-0.5">{formatBRL(totals.available)}</p>
          </div>
          <PiggyBank className="w-8 h-8 text-[#065F46]" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-3 rounded-2xl bg-white/85">
            <span className="text-[10px] font-bold text-[#065F46] block">Recebido</span>
            <span className="text-xs font-black text-[#2D2620]">{formatBRL(totals.received)}</span>
          </div>
          <div className="p-3 rounded-2xl bg-white/85">
            <span className="text-[10px] font-bold text-[#7C2D12] block">Gasto</span>
            <span className="text-xs font-black text-[#2D2620]">{formatBRL(totals.spent)}</span>
          </div>
          <div className="p-3 rounded-2xl bg-white/85">
            <span className="text-[10px] font-bold text-[#0C4A6E] block">Guardado</span>
            <span className="text-xs font-black text-[#2D2620]">{formatBRL(totals.saved)}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={() => openNew('entrada')}
            className="py-2.5 rounded-2xl bg-[#A7F3D0] text-[#064E3B] text-xs font-extrabold"
          >
            + Entrada
          </button>
          <button
            onClick={() => openNew('gasto')}
            className="py-2.5 rounded-2xl bg-[#F8BBD0] text-[#881337] text-xs font-extrabold"
          >
            - Gasto
          </button>
          <button
            onClick={() => openNew('guardado')}
            className="py-2.5 rounded-2xl bg-[#BAE6FD] text-[#0C4A6E] text-xs font-extrabold"
          >
            Guardar
          </button>
        </div>
      </div>

      <div className="p-5 rounded-3xl bg-[#FFFBF5] space-y-3">
        <h3 className="text-sm font-extrabold text-[#2D2620]">Reservas & Dinheiro Guardado</h3>
        <div className="grid grid-cols-2 gap-2.5">
          {Object.entries(totals.savedByBox).map(([box, val]) => (
            <div key={box} className="p-3.5 rounded-2xl bg-[#E0F2FE]">
              <span className="text-xs font-bold text-[#0C4A6E] block">{box}</span>
              <span className="text-base font-black text-[#2D2620] mt-0.5 block">{formatBRL(val)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="p-5 rounded-3xl bg-[#FFFBF5]">
        <h3 className="text-sm font-extrabold text-[#2D2620] mb-2">Gastos por categoria</h3>
        <PastelBarChart
          data={expenseChartData}
          barColor="#F9A89B"
          unit=""
          emptyMessage="Nenhum gasto registrado neste período."
        />
      </div>

      <div className="space-y-2.5">
        <h3 className="text-sm font-extrabold text-[#2D2620] px-1">Movimentações</h3>
        {filteredItems.length === 0 ? (
          <div className="p-6 rounded-3xl bg-[#FFFBF5] text-center text-xs text-[#7A7067]">
            Nenhum lançamento neste período.
          </div>
        ) : (
          [...filteredItems]
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
            .map((item) => (
              <div key={item.id} className="p-4 rounded-3xl bg-[#FFFBF5] flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[10px] font-bold px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          item.type === 'entrada'
                            ? '#A7F3D0'
                            : item.type === 'guardado'
                            ? '#BAE6FD'
                            : '#F8BBD0',
                        color:
                          item.type === 'entrada'
                            ? '#064E3B'
                            : item.type === 'guardado'
                            ? '#0C4A6E'
                            : '#881337'
                      }}
                    >
                      {item.type === 'entrada' ? 'Recebido' : item.type === 'guardado' ? 'Guardado' : item.category}
                    </span>
                    <span className="text-[11px] text-[#8A7E72]">{formatDateBR(item.date)}</span>
                  </div>
                  <p className="font-extrabold text-sm text-[#2D2620] mt-1">{item.description}</p>
                  {item.type === 'guardado' && (
                    <p className="text-[11px] text-[#0C4A6E]">Destino: {item.category}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`font-black text-sm ${
                      item.type === 'entrada'
                        ? 'text-[#065F46]'
                        : item.type === 'guardado'
                        ? 'text-[#0C4A6E]'
                        : 'text-[#881337]'
                    }`}
                  >
                    {item.type === 'entrada' ? '+' : '-'} {formatBRL(item.amount)}
                  </span>
                  <button
                    onClick={() => {
                      setEditing(item);
                      setForm({ ...item });
                      setModalOpen(true);
                    }}
                    className="p-1 text-[#7A7067]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => onDelete(item.id)} className="p-1 text-[#7A7067] hover:text-[#D94848]">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Lançamento' : 'Novo Lançamento Financeiro'}
        accentColor="#A7F3D0"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSave({ ...form, amount: Number(form.amount) || 0 }, editing?.id || null);
            setModalOpen(false);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'entrada', label: 'Recebido' },
              { id: 'gasto', label: 'Gasto' },
              { id: 'guardado', label: 'Guardar' }
            ].map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() =>
                  setForm({
                    ...form,
                    type: t.id,
                    category:
                      t.id === 'entrada'
                        ? 'Recebido'
                        : t.id === 'guardado'
                        ? savingsCategories[0] || 'Futuro'
                        : expenseCategories[0] || 'Alimentação'
                  })
                }
                className={`py-2 rounded-2xl text-xs font-extrabold ${
                  form.type === t.id ? 'bg-[#2D2620] text-white' : 'bg-[#FAF7F2] text-[#6E645B]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs font-bold text-[#5C534A]">Descrição</label>
            <input
              type="text"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Ex: Mesada, Lanche, Reserva Wishlist..."
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Valor (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Data</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
          </div>

          {form.type !== 'entrada' && (
            <>
              <div>
                <label className="text-xs font-bold text-[#5C534A]">
                  {form.type === 'guardado' ? 'Caixinha de destino' : 'Categoria de gasto'}
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                >
                  {(form.type === 'guardado' ? savingsCategories : expenseCategories).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Nova categoria..."
                  className="flex-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newCatName.trim()) {
                      onAddCategory(form.type, newCatName.trim());
                      setForm({ ...form, category: newCatName.trim() });
                      setNewCatName('');
                    }
                  }}
                  className="px-3 py-2 rounded-2xl bg-[#A7F3D0] text-[#064E3B] text-xs font-bold"
                >
                  + Criar
                </button>
              </div>
            </>
          )}

          <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
            Salvar Lançamento
          </button>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// SEÇÃO 8: PROGRESSO E AGENDA
// ============================================================================
function ProgressAndAgendaSection({ events, onSaveEvent, onDeleteEvent, analyticsData }) {
  const [subTab, setSubTab] = useState('agenda');
  const [calView, setCalView] = useState('mensal');
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [eventModal, setEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [eventForm, setEventForm] = useState({
    title: '',
    date: getTodayStr(),
    startTime: '09:00',
    endTime: '10:00',
    category: 'Pessoal',
    description: '',
    reminder: false
  });

  const handleToggleReminder = async (checked) => {
    setEventForm((f) => ({ ...f, reminder: checked }));
    if (checked && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch (e) {}
    }
  };

  const monthDays = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1);
    const lastDay = new Date(y, m, 0);
    const startPad = firstDay.getDay();
    const cells = [];
    for (let i = 0; i < startPad; i++) cells.push(null);
    for (let d = 1; d <= lastDay.getDate(); d++) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [selectedDate]);

  const weekDaysList = useMemo(() => {
    const base = new Date(selectedDate + 'T12:00:00');
    const dayOfWeek = base.getDay();
    const sunday = new Date(base);
    sunday.setDate(base.getDate() - dayOfWeek);
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + idx);
      return d.toISOString().split('T')[0];
    });
  }, [selectedDate]);

  const EVENT_CAT_COLORS = {
    Estudos: '#FDE68A',
    Saúde: '#BAE6FD',
    Treino: '#F9A89B',
    Pessoal: '#F8BBD0',
    Criatividade: '#DDD6FE'
  };

  const [periodFilter, setPeriodFilter] = useState('semanal');
  const filterByPeriod = (dateStr) => {
    if (!dateStr || periodFilter === 'tudo') return true;
    const diffDays = (new Date(getTodayStr()) - new Date(dateStr)) / (1000 * 60 * 60 * 24);
    return periodFilter === 'semanal' ? diffDays <= 7 && diffDays >= 0 : diffDays <= 30 && diffDays >= 0;
  };

  const progressSummary = useMemo(() => {
    const filteredStudies = analyticsData.studySessions.filter((s) => filterByPeriod(s.date));
    const filteredWorkouts = analyticsData.workouts.filter((w) => filterByPeriod(w.date));
    const filteredSleep = analyticsData.sleepLogs.filter((s) => filterByPeriod(s.date));
    const filteredYoga = analyticsData.yogaLogs.filter((y) => filterByPeriod(y.date));
    const filteredNews = analyticsData.newspaperLogs.filter((n) => filterByPeriod(n.date));
    const filteredMeals = analyticsData.meals.filter((m) => filterByPeriod(m.date));
    const filteredMoods = analyticsData.moodLogs.filter((m) => filterByPeriod(m.date));

    const studyHours = Number(
      (filteredStudies.reduce((a, b) => a + (Number(b.durationMinutes) || 0), 0) / 60).toFixed(1)
    );
    const avgSleep = filteredSleep.length
      ? Number(
          (filteredSleep.reduce((a, b) => a + (Number(b.hours) || 0), 0) / filteredSleep.length).toFixed(1)
        )
      : 0;

    return {
      studyHours,
      workoutsCount: filteredWorkouts.length,
      avgSleep,
      yogaCount: filteredYoga.length,
      newsCount: filteredNews.length,
      mealsCount: filteredMeals.length,
      moodsCount: filteredMoods.length,
      comparisonChart: [
        { label: 'Estudos (h)', value: studyHours, color: '#FDE68A' },
        { label: 'Treinos', value: filteredWorkouts.length, color: '#F9A89B' },
        { label: 'Yoga', value: filteredYoga.length, color: '#DDD6FE' },
        { label: 'Jornais', value: filteredNews.length, color: '#BAE6FD' },
        { label: 'Refeições', value: filteredMeals.length, color: '#A7F3D0' }
      ]
    };
  }, [analyticsData, periodFilter]);

  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-black font-display text-[#2D2620]">Progresso & Agenda</h1>
        <p className="text-xs text-[#7A7067]">Seus compromissos e evolução real integrada</p>
      </div>

      <div className="flex gap-2 bg-[#FFFBF5] p-1.5 rounded-full">
        <button
          onClick={() => setSubTab('agenda')}
          className={`flex-1 py-2 rounded-full text-xs font-extrabold transition ${
            subTab === 'agenda' ? 'bg-[#BAE6FD] text-[#0C4A6E]' : 'text-[#6E645B]'
          }`}
        >
          Agenda
        </button>
        <button
          onClick={() => setSubTab('progresso')}
          className={`flex-1 py-2 rounded-full text-xs font-extrabold transition ${
            subTab === 'progresso' ? 'bg-[#F8BBD0] text-[#881337]' : 'text-[#6E645B]'
          }`}
        >
          Progresso Geral
        </button>
      </div>

      {subTab === 'agenda' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex gap-1 bg-[#FFFBF5] p-1 rounded-full">
              {['mensal', 'semanal', 'diaria'].map((v) => (
                <button
                  key={v}
                  onClick={() => setCalView(v)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize ${
                    calView === v ? 'bg-[#2D2620] text-white' : 'text-[#6E645B]'
                  }`}
                >
                  {v === 'diaria' ? 'Diária' : v === 'semanal' ? 'Semanal' : 'Mensal'}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setEditingEvent(null);
                setEventForm({
                  title: '',
                  date: selectedDate,
                  startTime: '09:00',
                  endTime: '10:00',
                  category: 'Pessoal',
                  description: '',
                  reminder: false
                });
                setEventModal(true);
              }}
              className="flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#BAE6FD] text-[#0C4A6E] text-xs font-extrabold"
            >
              <Plus className="w-4 h-4" />
              <span>Compromisso</span>
            </button>
          </div>

          <div className="flex items-center justify-between bg-[#FFFBF5] px-4 py-2.5 rounded-2xl">
            <span className="text-xs font-extrabold text-[#2D2620]">
              Data selecionada: {formatDateBR(selectedDate)}
            </span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs font-bold bg-[#FAF7F2] px-2.5 py-1 rounded-xl outline-none"
            />
          </div>

          {calView === 'mensal' && (
            <div className="p-4 rounded-3xl bg-[#FFFBF5]">
              <div className="grid grid-cols-7 text-center text-[10px] font-extrabold text-[#8A7E72] mb-2">
                {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthDays.map((cell, idx) => {
                  if (!cell) return <div key={idx} className="h-11" />;
                  const dayEvents = events.filter((e) => e.date === cell.iso);
                  const isSel = cell.iso === selectedDate;
                  return (
                    <button
                      key={cell.iso}
                      onClick={() => setSelectedDate(cell.iso)}
                      className={`h-11 rounded-2xl flex flex-col items-center justify-center text-xs font-bold transition ${
                        isSel ? 'bg-[#2D2620] text-white' : 'hover:bg-[#FAF7F2] text-[#2D2620]'
                      }`}
                    >
                      <span>{cell.day}</span>
                      {dayEvents.length > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F9A89B] mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {calView === 'semanal' && (
            <div className="grid grid-cols-7 gap-1.5 bg-[#FFFBF5] p-3 rounded-3xl">
              {weekDaysList.map((iso) => {
                const count = events.filter((e) => e.date === iso).length;
                const isSel = iso === selectedDate;
                return (
                  <button
                    key={iso}
                    onClick={() => setSelectedDate(iso)}
                    className={`py-3 rounded-2xl flex flex-col items-center text-xs font-bold ${
                      isSel ? 'bg-[#BAE6FD] text-[#0C4A6E]' : 'bg-[#FAF7F2] text-[#5C534A]'
                    }`}
                  >
                    <span className="text-[10px]">{iso.slice(8, 10)}/{iso.slice(5, 7)}</span>
                    <span className="mt-1 text-[10px] font-extrabold">{count} ev.</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold text-[#2D2620] px-1">
              Compromissos em {formatDateBR(selectedDate)}
            </h4>
            {events.filter((e) => e.date === selectedDate).length === 0 ? (
              <div className="p-6 rounded-3xl bg-[#FFFBF5] text-center text-xs text-[#7A7067]">
                Nenhum compromisso marcado para esta data.
              </div>
            ) : (
              events
                .filter((e) => e.date === selectedDate)
                .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''))
                .map((ev) => (
                  <div
                    key={ev.id}
                    className="p-4 rounded-3xl flex items-start justify-between"
                    style={{ backgroundColor: `${EVENT_CAT_COLORS[ev.category] || '#BAE6FD'}77` }}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-extrabold text-[#2D2620]">
                          {ev.startTime} - {ev.endTime}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-[#3D352E]">
                          {ev.category}
                        </span>
                        {ev.reminder && <Bell className="w-3.5 h-3.5 text-[#0C4A6E]" />}
                      </div>
                      <p className="font-extrabold text-sm text-[#2D2620] mt-1">{ev.title}</p>
                      {ev.description && <p className="text-xs text-[#4A423B] mt-0.5">{ev.description}</p>}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setEditingEvent(ev);
                          setEventForm({ ...ev });
                          setEventModal(true);
                        }}
                        className="p-1.5 text-[#4A423B]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteEvent(ev.id)}
                        className="p-1.5 text-[#4A423B] hover:text-[#D94848]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>

          <Modal
            isOpen={eventModal}
            onClose={() => setEventModal(false)}
            title={editingEvent ? 'Editar Compromisso' : 'Novo Compromisso'}
            accentColor="#BAE6FD"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onSaveEvent(eventForm, editingEvent?.id || null);
                setEventModal(false);
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Nome do compromisso</label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Data</label>
                  <input
                    type="date"
                    required
                    value={eventForm.date}
                    onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Categoria</label>
                  <select
                    value={eventForm.category}
                    onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  >
                    {Object.keys(EVENT_CAT_COLORS).map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Início</label>
                  <input
                    type="time"
                    value={eventForm.startTime}
                    onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C534A]">Término</label>
                  <input
                    type="time"
                    value={eventForm.endTime}
                    onChange={(e) => setEventForm({ ...eventForm, endTime: e.target.value })}
                    className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-[#5C534A]">Descrição</label>
                <textarea
                  rows={2}
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#5C534A]">
                <input
                  type="checkbox"
                  checked={eventForm.reminder}
                  onChange={(e) => handleToggleReminder(e.target.checked)}
                />
                <span>Ativar lembrete visual / notificação do navegador</span>
              </label>
              <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
                Salvar Compromisso
              </button>
            </form>
          </Modal>
        </div>
      )}

      {subTab === 'progresso' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 bg-[#FFFBF5] p-1 rounded-full">
            {[
              { id: 'semanal', label: 'Últimos 7 dias' },
              { id: 'mensal', label: 'Últimos 30 dias' },
              { id: 'tudo', label: 'Histórico completo' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriodFilter(p.id)}
                className={`flex-1 py-2 rounded-full text-xs font-bold ${
                  periodFilter === p.id ? 'bg-[#2D2620] text-white' : 'text-[#6E645B]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-3xl bg-[#FDE68A]/65">
              <span className="text-xs font-bold text-[#78350F]">Horas estudadas</span>
              <p className="text-2xl font-black text-[#2D2620] mt-1">{progressSummary.studyHours}h</p>
            </div>
            <div className="p-4 rounded-3xl bg-[#BAE6FD]/75">
              <span className="text-xs font-bold text-[#0C4A6E]">Média de sono</span>
              <p className="text-2xl font-black text-[#2D2620] mt-1">
                {progressSummary.avgSleep > 0 ? `${progressSummary.avgSleep}h` : 'Sem registros'}
              </p>
            </div>
            <div className="p-4 rounded-3xl bg-[#F9A89B]/40">
              <span className="text-xs font-bold text-[#7C2D12]">Treinos & Yoga</span>
              <p className="text-2xl font-black text-[#2D2620] mt-1">
                {progressSummary.workoutsCount + progressSummary.yogaCount} práticas
              </p>
            </div>
            <div className="p-4 rounded-3xl bg-[#DDD6FE]/70">
              <span className="text-xs font-bold text-[#4C1D95]">Check-ins de humor</span>
              <p className="text-2xl font-black text-[#2D2620] mt-1">{progressSummary.moodsCount} dias</p>
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-[#FFFBF5]">
            <h3 className="text-sm font-extrabold text-[#2D2620] mb-1">
              Panorama integrado do Atelier Manu
            </h3>
            <p className="text-[11px] text-[#8A7E72] mb-3">
              Alimentado automaticamente pelos seus registros reais
            </p>
            <PastelBarChart
              data={progressSummary.comparisonChart}
              emptyMessage="Comece a registrar seus hábitos, estudos e treinos para ver seu gráfico real."
            />
          </div>

          <div className="p-5 rounded-3xl bg-[#FFFBF5] space-y-3">
            <h3 className="text-sm font-extrabold text-[#2D2620]">
              Histórico de Humor da Capivarinha
            </h3>
            {analyticsData.moodLogs.length === 0 ? (
              <div className="flex flex-col items-center text-center py-4 space-y-2">
                <CapybaraAvatar emotion="neutra" size={64} showBackdrop={true} />
                <p className="text-xs text-[#7A7067]">
                  Selecione como você está na tela inicial para registrar seu humor aqui.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[...analyticsData.moodLogs]
                  .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                  .slice(0, 12)
                  .map((m) => {
                    const emoObj = EMOTIONS.find((e) => e.id === m.emotion);
                    return (
                      <div
                        key={m.id}
                        className="p-3 rounded-2xl bg-[#FAF7F2] flex items-center gap-2.5"
                      >
                        <CapybaraAvatar
                          emotion={m.emotion || 'neutra'}
                          size={44}
                          showBackdrop={true}
                        />
                        <div className="min-w-0">
                          <span className="text-xs font-extrabold text-[#2D2620] block truncate">
                            {emoObj?.label || 'Neutra'}
                          </span>
                          <span className="text-[10px] text-[#7A7067] block">
                            {formatDateBR(m.date)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SEÇÃO 9: ESPIRITUALIDADE (SOL EM VIRGEM, LUA EM ESCORPIÃO, NUMEROLOGIA E TARÔ)
// ============================================================================
function SpiritualitySection({
  tarotLogs,
  spiritualNotes,
  userSettings,
  onUpdateSettings,
  onSaveRecord,
  onDeleteRecord
}) {
  const todayStr = getTodayStr();
  const [noteInput, setNoteInput] = useState('');
  const [birthModal, setBirthModal] = useState(false);
  const [birthForm, setBirthForm] = useState({
    birthCity: userSettings.birthCity || '',
    birthTime: userSettings.birthTime || ''
  });

  // Cálculo transparente de Numerologia Pessoal do Dia (21/09/2009 + Data de Hoje)
  const numerologyInfo = useMemo(() => {
    const reduceNumber = (num) => {
      let n = num;
      while (n > 9 && n !== 11 && n !== 22) {
        n = String(n)
          .split('')
          .reduce((acc, d) => acc + Number(d), 0);
      }
      return n;
    };

    // Caminho de vida de Manu (21/09/2009): 2+1 + 9 + 2+0+0+9 = 23 -> 5
    const lifePathSum = 2 + 1 + 9 + 2 + 0 + 0 + 9;
    const lifePath = reduceNumber(lifePathSum);

    // Dia pessoal de hoje: Dia atual + Mês atual + Ano pessoal
    const [y, m, d] = todayStr.split('-').map(Number);
    const todayDigitsSum = `${d}${m}${y}`
      .split('')
      .reduce((acc, digit) => acc + Number(digit), 0);
    const universalDay = reduceNumber(todayDigitsSum);
    const personalDay = reduceNumber(lifePath + universalDay);

    const meanings = {
      1: 'Iniciativa, autonomia e clareza para começar projetos pessoais.',
      2: 'Sensibilidade, escuta, cooperação e cuidado com os vínculos.',
      3: 'Expressão criativa, comunicação leve e alegria de aprender.',
      4: 'Organização prática, foco nos estudos e construção paciente.',
      5: 'Curiosidade, movimento, liberdade mental e novas descobertas.',
      6: 'Harmonia, acolhimento, estética e atenção ao bem-estar.',
      7: 'Introspecção, análise profunda, espiritualidade e autoconhecimento.',
      8: 'Realização, responsabilidade e equilíbrio material e emocional.',
      9: 'Compaixão, síntese de aprendizados e encerramento de ciclos.',
      11: 'Intuição elevada, inspiração criativa e percepção sutil.',
      22: 'Visão construtiva e capacidade de transformar sonhos em realidade.'
    };

    return {
      lifePath,
      universalDay,
      personalDay,
      formula: `Nascimento (21/09/2009 → ${lifePath}) + Data de hoje (${formatDateBR(todayStr)} → ${universalDay}) = ${personalDay}`,
      reflection: meanings[personalDay] || meanings[7]
    };
  }, [todayStr]);

  // Carta simbólica de Tarô do dia (1 por dia)
  const todayTarot = useMemo(
    () => tarotLogs.find((t) => t.date === todayStr) || null,
    [tarotLogs, todayStr]
  );

  const drawDailyTarot = async () => {
    if (todayTarot) return;
    const idx = Math.floor(Math.random() * TAROT_DECK.length);
    const card = TAROT_DECK[idx];
    await onSaveRecord('tarot_logs', {
      date: todayStr,
      cardName: card.name,
      meaning: card.meaning,
      advice: card.advice
    });
  };

  // Conselho astrológico simbólico baseado em Sol em Virgem + Lua em Escorpião
  const dailyAstrology = useMemo(() => {
    const reflections = [
      'Seu Sol em Virgem convida a organizar suas ideias com carinho e atenção aos detalhes, enquanto sua Lua em Escorpião pede profundidade emocional e autenticidade no que você sente.',
      'Hoje, honre o lado virginiano que gosta de clareza e rotina gentil, sem deixar de acolher as emoções intensas e intuitivas da sua Lua em Escorpião.',
      'A combinação de Virgem e Escorpião favorece estudos aprofundados, escrita reflexiva e perceber o que realmente importa além da superfície.'
    ];
    const idx = new Date().getDate() % reflections.length;
    return reflections[idx];
  }, []);

  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-black font-display text-[#2D2620]">Espiritualidade & Autoconhecimento</h1>
        <p className="text-xs text-[#7A7067]">Práticas simbólicas para reflexão interior e presença</p>
      </div>

      {/* Perfil Astrológico de Manu */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-[#DDD6FE]/80 via-[#FFFBF5] to-[#F8BBD0]/60 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B21B6]">
              Mapa Simbólico • 21/09/2009
            </span>
            <h3 className="text-base font-extrabold text-[#2D2620] mt-0.5">
              Sol em Virgem • Lua em Escorpião
            </h3>
          </div>
          <button
            onClick={() => setBirthModal(true)}
            className="px-3 py-1.5 rounded-full bg-white/80 text-[11px] font-bold text-[#5B21B6]"
          >
            {userSettings.birthCity && userSettings.birthTime
              ? `${userSettings.birthCity} • ${userSettings.birthTime}`
              : '+ Informar hora/cidade'}
          </button>
        </div>

        <p className="text-xs text-[#3D352E] leading-relaxed bg-white/75 p-3.5 rounded-2xl">
          {dailyAstrology}
        </p>

        {(!userSettings.birthCity || !userSettings.birthTime) && (
          <p className="text-[11px] text-[#6E645B]">
            Para cálculos que dependem de Ascendente e Casas Astrológicas, informe sua cidade e horário de nascimento acima.
          </p>
        )}
      </div>

      {/* Numerologia Diária Transparente */}
      <div className="p-5 rounded-3xl bg-[#FFFBF5] space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#2D2620]">Numerologia Simbólica do Dia</h3>
          <span className="w-8 h-8 rounded-full bg-[#FDE68A] text-[#78350F] font-black text-sm flex items-center justify-center">
            {numerologyInfo.personalDay}
          </span>
        </div>
        <p className="text-xs text-[#3D352E] leading-relaxed">{numerologyInfo.reflection}</p>
        <p className="text-[11px] text-[#7A7067] bg-[#FAF7F2] px-3 py-2 rounded-xl">
          Cálculo transparente: {numerologyInfo.formula}
        </p>
      </div>

      {/* Tarô Simbólico (1 Carta por Dia + Histórico) */}
      <div className="p-5 rounded-3xl bg-[#FFFBF5] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-[#2D2620]">Carta Simbólica do Dia</h3>
            <p className="text-[11px] text-[#7A7067]">Uma inspiração para reflexão pessoal</p>
          </div>
          {!todayTarot && (
            <button
              onClick={drawDailyTarot}
              className="px-4 py-2 rounded-full bg-[#DDD6FE] text-[#4C1D95] text-xs font-extrabold"
            >
              Tirar carta de hoje
            </button>
          )}
        </div>

        {todayTarot ? (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#DDD6FE]/60 to-[#BAE6FD]/50 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#4C1D95]">
              Arcano de {formatDateBR(todayTarot.date)}
            </span>
            <h4 className="text-lg font-black text-[#2D2620]">{todayTarot.cardName}</h4>
            <p className="text-xs font-semibold text-[#3D352E]">{todayTarot.meaning}</p>
            <p className="text-xs text-[#4A423B] italic pt-1">Conselho reflexivo: {todayTarot.advice}</p>
          </div>
        ) : (
          <p className="text-xs text-[#7A7067] bg-[#FAF7F2] p-3.5 rounded-2xl">
            Você ainda não tirou sua carta simbólica hoje. Clique no botão acima quando sentir vontade de refletir.
          </p>
        )}

        {tarotLogs.length > 1 && (
          <div className="pt-2 space-y-1.5">
            <span className="text-[11px] font-bold text-[#6E645B] block">Cartas anteriores</span>
            {[...tarotLogs]
              .filter((t) => t.date !== todayStr)
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
              .slice(0, 5)
              .map((t) => (
                <div key={t.id} className="flex justify-between text-xs text-[#5C534A] py-1 border-b border-[#FAF7F2]">
                  <span className="font-bold">{t.cardName}</span>
                  <span>{formatDateBR(t.date)}</span>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Diário Espiritual */}
      <div className="p-5 rounded-3xl bg-[#FFFBF5] space-y-3">
        <h3 className="text-sm font-extrabold text-[#2D2620]">Diário Espiritual</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!noteInput.trim()) return;
            await onSaveRecord('spiritual_notes', {
              date: todayStr,
              text: noteInput.trim()
            });
            setNoteInput('');
          }}
          className="space-y-2"
        >
          <textarea
            rows={3}
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Registre sonhos, intuições, gratidão ou reflexões simbólicas..."
            className="w-full p-3.5 rounded-2xl bg-[#FAF7F2] text-xs outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-full bg-[#1F1C1A] text-white text-xs font-bold"
          >
            Salvar anotação
          </button>
        </form>

        <div className="space-y-2 pt-1">
          {[...spiritualNotes]
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .map((note) => (
              <div key={note.id} className="p-3.5 rounded-2xl bg-[#FAF7F2] flex justify-between items-start gap-2">
                <div>
                  <span className="text-[10px] font-bold text-[#5B21B6] block">{formatDateBR(note.date)}</span>
                  <p className="text-xs text-[#3D352E] mt-1 whitespace-pre-line">{note.text}</p>
                </div>
                <button
                  onClick={() => onDeleteRecord('spiritual_notes', note.id)}
                  className="text-[#9C8F84] hover:text-[#D94848]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
        </div>
      </div>

      <Modal
        isOpen={birthModal}
        onClose={() => setBirthModal(false)}
        title="Dados de Nascimento"
        subtitle="Para complementar suas reflexões astrológicas"
        accentColor="#DDD6FE"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onUpdateSettings(birthForm);
            setBirthModal(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Cidade de nascimento</label>
            <input
              type="text"
              value={birthForm.birthCity}
              onChange={(e) => setBirthForm({ ...birthForm, birthCity: e.target.value })}
              placeholder="Ex: Ribeirão Preto - SP"
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Horário de nascimento</label>
            <input
              type="time"
              value={birthForm.birthTime}
              onChange={(e) => setBirthForm({ ...birthForm, birthTime: e.target.value })}
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
            Salvar Dados
          </button>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// SEÇÃO 10: COTIDIANO (ROTINA PESSOAL, CHECKLISTS E CONSISTÊNCIA)
// ============================================================================
function DailyRoutineSection({ tasks, onSave, onDelete }) {
  const todayStr = getTodayStr();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [subtaskInput, setSubtaskInput] = useState('');
  const [form, setForm] = useState({
    title: '',
    time: '08:00',
    frequency: 'Diária',
    checklist: []
  });

  const toggleCompleteToday = async (task) => {
    const completedDates = task.completedDates || [];
    const exists = completedDates.includes(todayStr);
    const updated = exists
      ? completedDates.filter((d) => d !== todayStr)
      : [...completedDates, todayStr];
    await onSave({ completedDates: updated }, task.id);
  };

  const toggleSubtask = async (task, idx) => {
    const updatedList = (task.checklist || []).map((item, i) =>
      i === idx ? { ...item, done: !item.done } : item
    );
    await onSave({ checklist: updatedList }, task.id);
  };

  const openNew = () => {
    setEditing(null);
    setForm({ title: '', time: '08:00', frequency: 'Diária', checklist: [] });
    setModalOpen(true);
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black font-display text-[#2D2620]">Cotidiano & Rotina</h1>
          <p className="text-xs text-[#7A7067]">Seus hábitos, rituais e checklists organizados</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-1 px-4 py-2.5 rounded-full bg-[#FDE68A] text-[#78350F] text-xs font-extrabold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Atividade</span>
        </button>
      </div>

      {tasks.length === 0 ? (
        <div className="p-8 rounded-3xl bg-[#FFFBF5] flex flex-col items-center text-center space-y-2 text-sm text-[#7A7067]">
          <CapybaraAvatar emotion="feliz" size={76} showBackdrop={true} />
          <p>Crie sua primeira atividade ou hábito do cotidiano para montar sua rotina personalizada.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {[...tasks]
            .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
            .map((task) => {
              const isDoneToday = (task.completedDates || []).includes(todayStr);
              return (
                <div
                  key={task.id}
                  className={`p-4 rounded-3xl transition ${
                    isDoneToday ? 'bg-[#A7F3D0]/60' : 'bg-[#FFFBF5]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => toggleCompleteToday(task)}
                        className={`mt-0.5 w-7 h-7 rounded-2xl flex items-center justify-center transition ${
                          isDoneToday ? 'bg-[#A7F3D0] text-[#064E3B]' : 'bg-[#FAF7F2] text-[#9C8F84]'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <div>
                        <p
                          className={`font-extrabold text-sm ${
                            isDoneToday ? 'line-through text-[#5C534A]' : 'text-[#2D2620]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[#7A7067] mt-0.5">
                          {task.time} • {task.frequency} • {(task.completedDates || []).length} dias concluídos
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setEditing(task);
                          setForm({
                            title: task.title,
                            time: task.time || '08:00',
                            frequency: task.frequency || 'Diária',
                            checklist: task.checklist || []
                          });
                          setModalOpen(true);
                        }}
                        className="p-1.5 text-[#7A7067]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(task.id)}
                        className="p-1.5 text-[#7A7067] hover:text-[#D94848]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {task.checklist && task.checklist.length > 0 && (
                    <div className="mt-3 pl-10 space-y-1.5">
                      {task.checklist.map((sub, idx) => (
                        <button
                          key={idx}
                          onClick={() => toggleSubtask(task, idx)}
                          className="flex items-center gap-2 text-xs text-left text-[#4A423B] w-full"
                        >
                          <span
                            className={`w-4 h-4 rounded-md flex items-center justify-center ${
                              sub.done ? 'bg-[#A7F3D0] text-[#064E3B]' : 'bg-[#FAF7F2]'
                            }`}
                          >
                            {sub.done && <Check className="w-3 h-3" />}
                          </span>
                          <span className={sub.done ? 'line-through opacity-60' : ''}>{sub.text}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Atividade' : 'Nova Atividade do Cotidiano'}
        accentColor="#FDE68A"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSave(
              {
                ...form,
                completedDates: editing?.completedDates || []
              },
              editing?.id || null
            );
            setModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="text-xs font-bold text-[#5C534A]">Nome da atividade / hábito</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ex: Skincare matinal, Organizar mesa, Beber água..."
              className="w-full mt-1 px-4 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Horário</label>
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#5C534A]">Frequência</label>
              <select
                value={form.frequency}
                onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                className="w-full mt-1 px-3 py-2.5 rounded-2xl bg-[#FAF7F2] text-sm outline-none"
              >
                <option>Diária</option>
                <option>Segunda a Sexta</option>
                <option>Fins de semana</option>
                <option>Semanal</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#5C534A] block">Checklist de etapas (opcional)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                placeholder="Ex: Hidratante facial..."
                className="flex-1 px-3 py-2 rounded-2xl bg-[#FAF7F2] text-xs outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (subtaskInput.trim()) {
                    setForm({
                      ...form,
                      checklist: [...form.checklist, { text: subtaskInput.trim(), done: false }]
                    });
                    setSubtaskInput('');
                  }
                }}
                className="px-3 py-2 rounded-2xl bg-[#FDE68A] text-[#78350F] text-xs font-bold"
              >
                + Etapa
              </button>
            </div>
            {form.checklist.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-xs bg-[#FAF7F2] px-3 py-1.5 rounded-xl">
                <span>{item.text}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, checklist: form.checklist.filter((_, idx) => idx !== i) })
                  }
                  className="text-[#9C8F84]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button type="submit" className="w-full py-3 rounded-2xl bg-[#1F1C1A] text-white text-xs font-bold">
            Salvar Atividade
          </button>
        </form>
      </Modal>
    </div>
  );
}
