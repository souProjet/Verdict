<div align="center">

# ⚖️ Verdict

### **Décide. Maintenant.**

Un assistant décisionnel propulsé par l'IA qui t'aide à trancher tes dilemmes avec une réponse claire : **Oui** ou **Non**.

[Démo](#) · [Installation](#-installation) · [Configuration](#-configuration)

---

<img src="public/logo.svg" alt="Verdict Logo" width="120" />

</div>

## ✨ Concept

Tu hésites ? Tu procrastines ? **Verdict** est là pour trancher.

1. 🎯 **Décris ton dilemme** — texte ou voix
2. 🧠 **Réponds à 3 questions** — pour clarifier ton contexte
3. ⚡ **Obtiens un verdict** — catégorique, sans "peut-être"

> *"Dois-je quitter mon job ?"* → **Oui.** Tu es sous-payé et démotivé depuis 2 ans.

---

## 🚀 Fonctionnalités

| Fonctionnalité | Description |
|----------------|-------------|
| 🎤 **Reconnaissance vocale** | Whisper API — fonctionne sur tous les navigateurs |
| 🔊 **Synthèse vocale** | OpenAI TTS — voix naturelle haute qualité |
| 📳 **Feedback haptique** | Vibrations sur mobile pour chaque interaction |
| ⚡ **Réponses instantanées** | GPT-4 pour des décisions intelligentes |
| 🎨 **Interface immersive** | Orbe interactif avec animations fluides |
| 📱 **PWA** | Installable comme une app native |
| ♿ **Accessible** | ARIA labels, navigation clavier, lecteurs d'écran |

---

## 🛠 Installation

```bash
# Clone le repo
git clone https://github.com/ton-username/verdict.git
cd verdict

# Installe les dépendances
npm install

# Configure l'environnement
cp .env.example .env.local
# Édite .env.local avec ta clé API OpenAI

# Lance le serveur de développement
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000) 🎉

---

## ⚙️ Configuration

Crée un fichier `.env.local` à la racine :

```env
OPENAI_API_KEY=sk-your-openai-api-key
```

> 💡 Obtiens ta clé sur [platform.openai.com](https://platform.openai.com/api-keys)

---

## 🏗 Stack technique

<div align="center">

| Tech | Usage |
|:----:|:------|
| ![Next.js](https://img.shields.io/badge/Next.js-000?logo=nextdotjs&logoColor=white) | Framework React |
| ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) | Typage statique |
| ![Tailwind](https://img.shields.io/badge/Tailwind-38B2AC?logo=tailwindcss&logoColor=white) | Styling |
| ![OpenAI](https://img.shields.io/badge/OpenAI-412991?logo=openai&logoColor=white) | GPT-4, Whisper, TTS |

</div>

---

## 📁 Structure

```
verdict/
├── public/
│   ├── logo.svg          # Logo de l'app
│   ├── favicon.svg       # Favicon
│   └── manifest.json     # PWA manifest
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── decision/ # API GPT-4 pour les décisions
│   │   │   ├── speak/    # API Text-to-Speech
│   │   │   └── transcribe/ # API Whisper
│   │   ├── globals.css   # Styles globaux + animations
│   │   ├── layout.tsx    # Layout + SEO
│   │   └── page.tsx      # Page principale
│   └── components/
│       ├── DecisionOrb.tsx # Composant principal
│       └── Icons.tsx       # Bibliothèque d'icônes SVG
└── .env.local            # Variables d'environnement (non versionné)
```

---

## 🎨 Design

- **Thème sombre** avec accents violets (#8b5cf6)
- **Orbe central** animé qui réagit aux états
- **Glassmorphism** sur les inputs
- **Animations** fluides avec respect de `prefers-reduced-motion`
- **Mobile-first** avec adaptations desktop

---

## 📜 Licence

MIT © 2024

---

<div align="center">

**Fait avec 💜 et un peu d'hésitation**

*Qui a été résolue par Verdict.*

</div>
