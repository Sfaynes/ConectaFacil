"use strict";

const taskCatalog = window.conectafacilKnowledgeBase.tasks;

const popularDevicesByType = {
  "Celular": [
    { category: "Celular", brand: "Apple", model: "iPhone 15" },
    { category: "Celular", brand: "Samsung", model: "Galaxy A" },
    { category: "Celular", brand: "Motorola", model: "Moto G" },
    { category: "Celular", brand: "Apple", model: "iPhone SE" },
    { category: "Celular", brand: "Motorola", model: "Edge" },
    { category: "Celular", brand: "Samsung", model: "Galaxy S" },
    { category: "Celular", brand: "Xiaomi", model: "Redmi Note" },
    { category: "Celular", brand: "Xiaomi", model: "POCO" }
  ],
  "Streaming": [
    { category: "Streaming", brand: "Netflix", model: "" },
    { category: "Streaming", brand: "Globoplay", model: "" },
    { category: "Streaming", brand: "Prime Video", model: "" },
    { category: "Streaming", brand: "Max", model: "" },
    { category: "Streaming", brand: "Disney+", model: "" },
    { category: "Streaming", brand: "YouTube", model: "" },
    { category: "Streaming", brand: "Apple TV+", model: "" },
    { category: "Streaming", brand: "Paramount+", model: "" },
    { category: "Streaming", brand: "Mubi", model: "" },
    { category: "Streaming", brand: "Telecine", model: "" }
  ]
};

const recentTasksStorageKey = "conectafacil.recent-category-tasks.v2";
const legacyRecentTasksStorageKey = "conectafacil.recent-device-tasks.v1";
const legacyCustomTasksStorageKey = "conectafacil.custom-tasks.v1";
const legacyTaskRankingStorageKey = "conectafacil.device-task-choices.v1";
const deviceRankingStorageKey = "conectafacil.device-choices.v1";
const voicePreferenceKey = "conectafacil.voice-muted.v1";
const requestForm = document.querySelector("#request-form");
const requestInput = document.querySelector("#request-text");
const microphoneButton = document.querySelector("#speak-request");
const microphoneHint = document.querySelector("#microphone-hint");
const statusMessage = document.querySelector("#status-message");
const popularList = document.querySelector("#popular-list");
const popularSection = document.querySelector("#recent-tasks-section");
const popularTitle = document.querySelector("#popular-title");
const popularHint = document.querySelector("#popular-hint");
const popularDeviceHint = document.querySelector("#popular-device-hint");
const popularDevices = document.querySelector("#popular-devices");
const exploreTitle = document.querySelector("#explore-title");
const voiceToggle = document.querySelector("#voice-toggle");
const voiceToggleLabel = document.querySelector("#voice-toggle-label");
const welcomeScreen = document.querySelector("#welcome-screen");
const exploreScreen = document.querySelector("#explore-screen");
const configurationScreen = document.querySelector("#configuration-screen");
const deviceScreen = document.querySelector("#device-screen");
const supportScreen = document.querySelector("#support-screen");
const configurationRequestForm = document.querySelector("#configuration-request-form");
const configurationRequestInput = document.querySelector("#configuration-request-input");
const configurationTaskOptions = document.querySelector("#configuration-task-options");
const configurationDeviceLabel = document.querySelector("#configuration-device-label");
const deviceAutocomplete = document.querySelector("#device-autocomplete");
const autocompleteStatus = document.querySelector("#autocomplete-status");
const selectedTaskLabel = document.querySelector("#selected-task-label");
const selectedDeviceLabel = document.querySelector("#selected-device-label");
const deviceTypeButtons = document.querySelectorAll(".device-type-button");
const deviceDetails = document.querySelector("#device-details");
const brandField = document.querySelector("#brand-field");
const brandLabel = document.querySelector("#brand-label");
const brandSelect = document.querySelector("#brand-select");
const otherBrandField = document.querySelector("#other-brand-field");
const otherBrandLabel = document.querySelector("#other-brand-label");
const otherBrandInput = document.querySelector("#other-brand-input");
const modelField = document.querySelector("#model-field");
const modelSelect = document.querySelector("#model-select");
const otherModelField = document.querySelector("#other-model-field");
const modelInput = document.querySelector("#model-input");
const photoPicker = document.querySelector("#photo-picker");
const devicePhotoInput = document.querySelector("#device-photo");
const photoPreview = document.querySelector("#photo-preview");
const photoPreviewImage = document.querySelector("#photo-preview-image");
const removePhotoButton = document.querySelector("#remove-photo");
const supportDetail = document.querySelector("#support-detail");
const searchVideoOption = document.querySelector("#search-video-option");
const guidePanel = document.querySelector("#guide-panel");
const guideSource = document.querySelector("#guide-source");
const guideProgress = document.querySelector("#guide-progress");
const guideInstruction = document.querySelector("#guide-instruction");
const previousGuideStepButton = document.querySelector("#previous-guide-step");
const nextGuideStepButton = document.querySelector("#next-guide-step");
const createVideoPanel = document.querySelector("#create-video-panel");
const generateVideoButton = document.querySelector("#generate-video");
const videoGenerationStatus = document.querySelector("#video-generation-status");
const generatedVideoArea = document.querySelector("#generated-video-area");
const generatedVideo = document.querySelector("#generated-video");
const confirmDeviceButton = document.querySelector("#confirm-device");

let muted = readMutedPreference();
let recognition = null;
let selectedTask = "";
let customTaskTitle = "";
let selectedDeviceType = "";
let deviceConfirmed = false;
let unknownDevice = false;
let activeScreen = "welcome";
let photoUrl = "";
let generatedVideoUrl = "";
let cleanupVideoNarration = null;
let deviceRankingReadFailed = false;
let recentTasksReadFailed = false;
let autocompleteTimer = 0;
let autocompleteRequestId = 0;
let taskOptionsRequestId = 0;
let guideSteps = [];
let guideStepIndex = 0;
let guideRequestId = 0;
let cachedScript = null;
let pendingScript = null;
let videoGenerationId = 0;

const brandsByDeviceType = {
  "Celular": ["Apple", "Google", "LG", "Motorola", "Samsung", "Xiaomi"],
  "Streaming": [
    "Prime Video", "Apple TV+", "Disney+", "Globoplay", "Max",
    "Mubi", "Netflix", "Paramount+", "Telecine", "YouTube"
  ]
};

const modelsByDeviceType = {
  "Celular": {
    Apple: [
      "iPhone SE", "iPhone (outra linha)", "iPhone SE (2022)", "iPhone 11",
      "iPhone 12", "iPhone 12 mini", "iPhone 12 Pro", "iPhone 12 Pro Max",
      "iPhone 13", "iPhone 13 mini", "iPhone 13 Pro", "iPhone 13 Pro Max",
      "iPhone 14", "iPhone 14 Plus", "iPhone 14 Pro", "iPhone 14 Pro Max",
      "iPhone 15", "iPhone 15 Plus", "iPhone 15 Pro", "iPhone 15 Pro Max",
      "iPhone 16", "iPhone 16 Plus", "iPhone 16 Pro", "iPhone 16 Pro Max",
      "iPhone 16e", "iPhone 17", "iPhone 17e", "iPhone 17 Pro", "iPhone 17 Pro Max"
    ],
    Google: [
      "Pixel 6", "Pixel 6 Pro", "Pixel 7", "Pixel 7 Pro", "Pixel 8",
      "Pixel 8 Pro", "Pixel 8a", "Pixel 9", "Pixel 9 Pro", "Pixel 9 Pro XL"
    ],
    LG: [
      "LG K10", "LG K10 Novo", "LG K11+", "LG K12+", "LG K12 Max", "LG K22",
      "LG K22+", "LG K40s", "LG K41s", "LG K51s", "LG K52", "LG K61",
      "LG Q6", "LG Q7+", "LG Q60", "LG G6", "LG G7 ThinQ", "LG G8s ThinQ",
      "LG Velvet", "LG Wing"
    ],
    Motorola: [
      "Moto G", "Edge", "Razr", "Moto G04", "Moto G05", "Moto G06", "Moto G14",
      "Moto G15", "Moto G17", "Moto G23", "Moto G24", "Moto G34", "Moto G35",
      "Moto G54", "Moto G55", "Moto G75", "Moto G84", "Moto G85", "Moto G86",
      "Edge 40 Neo", "Edge 50 Fusion", "Edge 50 Pro", "Edge 60 Pro"
    ],
    Samsung: [
      "Galaxy A", "Galaxy S", "Galaxy M", "Galaxy Z", "Galaxy A03", "Galaxy A03 Core",
      "Galaxy A04", "Galaxy A04e", "Galaxy A04s", "Galaxy A05", "Galaxy A05s",
      "Galaxy A06", "Galaxy A07", "Galaxy A12", "Galaxy A13", "Galaxy A14",
      "Galaxy A15", "Galaxy A16", "Galaxy A17", "Galaxy A22", "Galaxy A23",
      "Galaxy A24", "Galaxy A25", "Galaxy A26", "Galaxy A32", "Galaxy A33",
      "Galaxy A34", "Galaxy A35", "Galaxy A36", "Galaxy A37", "Galaxy A52",
      "Galaxy A53", "Galaxy A54", "Galaxy A55", "Galaxy A56", "Galaxy A57",
      "Galaxy S21 FE", "Galaxy S22", "Galaxy S23", "Galaxy S24", "Galaxy S25",
      "Galaxy S25 Ultra", "Galaxy S25 FE", "Galaxy S26"
    ],
    Xiaomi: [
      "Redmi", "POCO", "Xiaomi (outra linha)", "Redmi 12", "Redmi 13C", "Redmi 14C",
      "Redmi Note 12", "Redmi Note 13", "Redmi Note 14", "POCO C65", "POCO X6 Pro",
      "POCO X7 Pro", "POCO X8 Pro"
    ]
  }
};

const additionalRecommendationsByDeviceType = {
  "Celular": [
    { title: "Ajustar o volume do celular", description: "Gerar orientações gerais com IA.", icon: "♪" },
    { title: "Ativar economia de bateria", description: "Gerar orientações gerais com IA.", icon: "⚡" }
  ],
  "Streaming": [
    { title: "Abrir o aplicativo", description: "Gerar orientações gerais com IA.", icon: "▶" },
    { title: "Encontrar um filme ou série", description: "Gerar orientações gerais com IA.", icon: "⌕" },
    { title: "Ativar ou ajustar legendas", description: "Gerar orientações gerais com IA.", icon: "CC" }
  ]
};

function readMutedPreference() {
  try {
    return sessionStorage.getItem(voicePreferenceKey) === "true";
  } catch {
    return false;
  }
}

function setMuted(nextMuted) {
  muted = nextMuted;
  voiceToggle.setAttribute("aria-pressed", String(muted));
  const label = muted ? "Ativar voz" : "Silenciar voz";
  voiceToggleLabel.textContent = label;
  voiceToggle.setAttribute("aria-label", label);

  try {
    sessionStorage.setItem(voicePreferenceKey, String(muted));
  } catch (error) {
    statusMessage.textContent = "A preferência de voz não pôde ser guardada nesta sessão.";
  }

  if (muted && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  } else if (!muted) {
    readCurrentScreen();
  }
}

function speak(text) {
  if (muted || !("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "pt-BR";
  utterance.onerror = () => {
    if (!statusMessage.textContent) {
      statusMessage.textContent = "Voz indisponível agora.";
    }
  };
  window.speechSynthesis.speak(utterance);
}

function readWelcome() {
  speak("O que você quer configurar? Digite o nome do celular ou do aplicativo, como iPhone ou Netflix, ou toque em mais opções.");
}

function readExploreScreen(message = "") {
  const prompt = "Escolha Celular ou Filmes e séries. Abaixo há celulares e aplicativos de streaming sugeridos.";
  speak(message ? `${message} ${prompt}` : prompt);
}

function readConfigurationScreen() {
  speak(`${getDeviceSummary()}. Escreva o que deseja configurar ou escolha uma configuração recente.`);
}

function getSelectedTaskTitle() {
  return selectedTask === "custom"
    ? customTaskTitle
    : taskCatalog[selectedTask]?.title || "";
}

function readDeviceScreen() {
  const taskName = getSelectedTaskTitle();
  const taskPrompt = taskName ? `Você escolheu ${taskName}.` : "";
  if (selectedDeviceType === "Streaming") {
    speak(`${taskPrompt} Escolha o aplicativo de filmes e séries, como Netflix ou Globoplay.`);
    return;
  }
  speak(`${taskPrompt} Escolha a marca e o modelo do celular, ou continue sem saber esses dados.`);
}

function readCurrentScreen() {
  if (activeScreen === "explore") {
    readExploreScreen();
  } else if (activeScreen === "configuration") {
    readConfigurationScreen();
  } else if (activeScreen === "device") {
    readDeviceScreen();
  } else if (activeScreen === "support") {
    const taskTitle = getSelectedTaskTitle();
    speak(`Como pretende aprender sobre ${taskTitle}? Escolha passo a passo, buscar vídeos na internet ou criar passo a passo com vídeo.`);
  } else if (activeScreen === "guide") {
    speak(guideInstruction.textContent);
  } else if (activeScreen === "create-video") {
    speak("Crie um vídeo ilustrado com os passos selecionados.");
  } else {
    readWelcome();
  }
}

function showDeviceScreen(taskId) {
  const deviceType = selectedDeviceType;
  if (!deviceType) {
    statusMessage.textContent = "Escolha Celular ou Filmes e séries para continuar.";
    speak(statusMessage.textContent);
    deviceTypeButtons[0].focus();
    return false;
  }

  const isStreaming = deviceType === "Streaming";
  scheduleDeviceSuggestions("");
  selectedTask = taskId || selectedTask;
  document.querySelector("#device-title").textContent = isStreaming
    ? "Qual aplicativo?"
    : "Qual a marca e o modelo do celular?";
  selectedTaskLabel.textContent = selectedTask
    ? `${getSelectedTaskTitle()} · ${getCategoryLabel(selectedDeviceType)}`
    : isStreaming ? "Categoria: Filmes e séries" : "Categoria: Celular";
  welcomeScreen.hidden = true;
  exploreScreen.hidden = true;
  configurationScreen.hidden = true;
  deviceScreen.hidden = false;
  activeScreen = "device";
  statusMessage.textContent = "";
  unknownDevice = false;
  deviceConfirmed = false;
  deviceDetails.hidden = false;
  photoPicker.hidden = true;
  clearPhoto();
  brandField.hidden = false;
  brandLabel.textContent = isStreaming ? "Aplicativo" : "Marca";
  modelField.hidden = isStreaming;
  confirmDeviceButton.textContent = isStreaming ? "Continuar" : "Confirmar celular";
  deviceTypeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.deviceType === deviceType));
  });
  if (selectedDeviceType) {
    fillBrandOptions(selectedDeviceType);
  }
  fillModelOptions("");
  brandSelect.value = "";
  modelSelect.value = "";
  otherBrandInput.value = "";
  modelInput.value = "";
  otherBrandField.hidden = true;
  otherModelField.hidden = true;
  speakDeviceScreen();
  document.querySelector("#device-title").focus();
  return true;
}

function speakDeviceScreen() {
  readDeviceScreen();
}

function clearGeneratedVideo() {
  generatedVideo.pause();
  if (cleanupVideoNarration) {
    cleanupVideoNarration();
    cleanupVideoNarration = null;
  }
  if (generatedVideoUrl) {
    generatedVideo.removeAttribute("src");
    generatedVideo.load();
    URL.revokeObjectURL(generatedVideoUrl);
    generatedVideoUrl = "";
  }
  generatedVideoArea.hidden = true;
}

function showWelcomeScreen() {
  videoGenerationId += 1;
  guideRequestId += 1;
  cachedScript = null;
  pendingScript = null;
  generateVideoButton.disabled = false;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  clearGeneratedVideo();
  videoGenerationStatus.textContent = "";
  configurationRequestInput.value = "";
  brandSelect.value = "";
  modelSelect.value = "";
  otherBrandInput.value = "";
  modelInput.value = "";
  unknownDevice = false;
  clearPhoto();
  exploreScreen.hidden = true;
  configurationScreen.hidden = true;
  deviceScreen.hidden = true;
  supportScreen.hidden = true;
  welcomeScreen.hidden = false;
  activeScreen = "welcome";
  selectedTask = "";
  customTaskTitle = "";
  selectedDeviceType = "";
  deviceConfirmed = false;
  scheduleDeviceSuggestions("");
  deviceTypeButtons.forEach((button) => button.setAttribute("aria-pressed", "false"));
  statusMessage.textContent = "";
  requestInput.value = "";
  readWelcome();
  requestInput.focus();
}

function showExploreScreen(message = "") {
  welcomeScreen.hidden = true;
  configurationScreen.hidden = true;
  deviceScreen.hidden = true;
  supportScreen.hidden = true;
  exploreScreen.hidden = false;
  activeScreen = "explore";
  exploreTitle.textContent = "Escolha Celular ou Filmes e séries";
  renderPopularDevices();
  statusMessage.textContent = message;
  document.querySelector("#explore-title").focus();
  readExploreScreen(message);
}

function showConfigurationScreen(message = "") {
  welcomeScreen.hidden = true;
  exploreScreen.hidden = true;
  deviceScreen.hidden = true;
  supportScreen.hidden = true;
  configurationScreen.hidden = false;
  activeScreen = "configuration";
  selectedTask = "";
  customTaskTitle = "";
  configurationRequestInput.value = "";
  deviceConfirmed = true;
  configurationDeviceLabel.textContent = getDeviceSummary();
  renderConfigurationTaskOptions();
  renderPopularTasks();
  statusMessage.textContent = message;
  document.querySelector("#configuration-title").focus();
  readConfigurationScreen();
}

function showConfigurationForSuggestion(suggestion) {
  scheduleDeviceSuggestions("");
  selectedDeviceType = getDeviceTypeFromCategory(suggestion.category);
  if (!selectedDeviceType) {
    statusMessage.textContent = "Essa sugestão não pertence a uma categoria disponível.";
    speak(statusMessage.textContent);
    return;
  }
  fillBrandOptions(selectedDeviceType);
  if (selectedDeviceType === "Streaming") {
    deviceDetails.hidden = false;
    brandField.hidden = false;
    document.querySelector("#device-title").textContent = "Qual aplicativo?";
    brandLabel.textContent = "Aplicativo";
    modelField.hidden = true;
    confirmDeviceButton.textContent = "Continuar";
    selectedTaskLabel.textContent = "Categoria: Filmes e séries";
    brandSelect.value = addSelectOption(brandSelect, suggestion.brand);
    modelSelect.value = "";
    otherBrandField.hidden = true;
    otherModelField.hidden = true;
    unknownDevice = false;
    clearPhoto();
  } else {
    fillModelOptions("");
    applyDeviceSuggestion(suggestion);
  }
  deviceConfirmed = true;
  const message = recordDeviceChoice()
    ? ""
    : "Seleção concluída, mas não foi possível atualizar a ordem dos mais buscados.";
  showConfigurationScreen(message);
  if (message) speak(message);
}

function getStreamingDisplayName(brand) {
  if (brand === "Prime Video") return "Amazon Prime Video";
  if (brand === "Max") return "Max (HBO Max)";
  return brand;
}

function fillBrandOptions(deviceType) {
  const isStreaming = deviceType === "Streaming";
  brandSelect.replaceChildren(new Option(isStreaming ? "Escolha o aplicativo" : "Escolha a marca", ""));
  otherBrandLabel.textContent = isStreaming ? "Qual aplicativo?" : "Qual marca?";
  otherBrandInput.placeholder = isStreaming ? "Digite o nome do aplicativo" : "Digite a marca";
  const brands = [...(brandsByDeviceType[deviceType] || [])]
    .sort((first, second) => {
      const firstLabel = isStreaming ? getStreamingDisplayName(first) : first;
      const secondLabel = isStreaming ? getStreamingDisplayName(second) : second;
      return firstLabel.localeCompare(secondLabel, "pt-BR", { sensitivity: "base" });
    });
  for (const brand of brands) {
    brandSelect.add(new Option(isStreaming ? getStreamingDisplayName(brand) : brand, brand));
  }
}

function fillModelOptions(brand) {
  modelSelect.replaceChildren(new Option("Escolha o modelo", ""));
  const deviceModels = modelsByDeviceType[selectedDeviceType] || {};
  const models = [...(deviceModels[brand] || deviceModels.default || [])]
    .sort((first, second) => first.localeCompare(second, "pt-BR", { sensitivity: "base", numeric: true }));
  for (const model of models) {
    modelSelect.add(new Option(model, model));
  }
}

function updatePhotoPicker() {
  photoPicker.hidden = !unknownDevice;
}

function clearPhoto() {
  if (photoUrl) {
    URL.revokeObjectURL(photoUrl);
    photoUrl = "";
  }
  devicePhotoInput.value = "";
  photoPreviewImage.removeAttribute("src");
  photoPreview.hidden = true;
}

function getDeviceNameParts(brand, model) {
  const details = [brand, model].filter((value) => value && value !== "unknown");
  if (details.length === 2 && normalizeText(model).startsWith(`${normalizeText(brand)} `)) {
    details.shift();
  }
  return details;
}

function getDeviceSummary() {
  const { brand, model } = getSelectedDeviceDetails();
  if (selectedDeviceType === "Streaming") {
    return brand ? `Filmes e séries · ${getStreamingDisplayName(brand)}` : "Filmes e séries";
  }
  const details = getDeviceNameParts(brand, model);
  if (!details.length && devicePhotoInput.files.length) {
    details.push("foto selecionada");
  }
  if (!details.length) {
    details.push("marca e modelo não informados");
  }
  return `${selectedDeviceType} · ${details.join(" ")}`;
}

function getSelectedDeviceDetails() {
  return {
    brand: brandSelect.value === "other" ? otherBrandInput.value.trim() : brandSelect.value,
    model: selectedDeviceType === "Streaming"
      ? ""
      : modelSelect.value === "other" ? modelInput.value.trim() : modelSelect.value
  };
}

function isIphone17() {
  const { brand, model } = getSelectedDeviceDetails();
  return selectedDeviceType === "Celular"
    && normalizeText(brand) === "apple"
    && normalizeText(model) === "iphone 17";
}

function getSelectedDeviceName() {
  const { brand, model } = getSelectedDeviceDetails();
  if (selectedDeviceType === "Streaming") {
    return brand ? getStreamingDisplayName(brand) : "Filmes e séries";
  }
  const details = getDeviceNameParts(brand, model);
  return details.join(" ") || selectedDeviceType;
}

function getVideoSearchUrl() {
  const { brand, model } = getSelectedDeviceDetails();
  const categoryOrService = selectedDeviceType === "Streaming"
    ? brand
    : selectedDeviceType;
  const query = [
    getSelectedTaskTitle(),
    categoryOrService,
    selectedDeviceType === "Streaming" ? "" : brand,
    model
  ].filter((value) => value && value !== "unknown").join(" ");
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

function showSupportScreen() {
  guideRequestId += 1;
  welcomeScreen.hidden = true;
  exploreScreen.hidden = true;
  configurationScreen.hidden = true;
  deviceScreen.hidden = true;
  supportScreen.hidden = false;
  activeScreen = "support";
  selectedDeviceLabel.textContent = selectedTask === "custom"
    ? `${customTaskTitle} · ${getDeviceSummary()}`
    : getDeviceSummary();
  searchVideoOption.href = getVideoSearchUrl();
  supportDetail.hidden = true;
  guidePanel.hidden = true;
  createVideoPanel.hidden = true;
  statusMessage.textContent = "";
  document.querySelector("#support-title").focus();
  readCurrentScreen();
}

function returnToModelScreen() {
  configurationScreen.hidden = true;
  deviceScreen.hidden = false;
  deviceConfirmed = false;
  activeScreen = "device";
  statusMessage.textContent = "";
  document.querySelector("#device-title").focus();
  readDeviceScreen();
}

function getGuideSteps() {
  if (selectedTask === "install-app") {
    return [
      "Na tela de início, abra a App Store.",
      "Toque em Buscar e digite o nome do aplicativo.",
      "Escolha o aplicativo e confira o preço. Se for gratuito, toque em Obter.",
      "Se solicitado, pressione duas vezes o botão lateral e confirme com Face ID ou senha.",
      "Quando o download terminar, toque em Abrir."
    ];
  }
  if (selectedTask === "custom") {
    if (selectedDeviceType === "Streaming") {
      const { brand } = getSelectedDeviceDetails();
      return [
        `Abra o aplicativo ${brand || "de filmes e séries"} no aparelho em que você assiste.`,
        `Procure uma opção relacionada a "${customTaskTitle}" no aplicativo.`,
        "Confira as informações antes de confirmar. Os nomes dos menus podem variar conforme a versão.",
        `Se não encontrar, consulte a ajuda oficial do ${brand || "aplicativo"}.`
      ];
    }
    return [
      "Confirme a categoria, a marca e o modelo do celular.",
      `Abra as configurações e procure por: ${customTaskTitle}.`,
      "Se houver uma busca no menu, use palavras do seu pedido.",
      "Antes de alterar uma opção sensível, consulte o manual oficial do modelo.",
      "Faça uma alteração por vez e confira se resolveu o que deseja."
    ];
  }
  if (selectedTask === "bluetooth" && selectedDeviceType === "Celular") {
    return [
      "Abra Configuracoes no celular.",
      "Toque em Dispositivos conectados ou Bluetooth.",
      "Ative o Bluetooth, se estiver desligado.",
      "Toque em Parear novo dispositivo e escolha o acessorio.",
      "Siga a confirmacao que aparecer na tela."
    ];
  }
  if (selectedTask === "brightness" && selectedDeviceType === "Celular") {
    if (brandSelect.value === "Apple") {
      return [
        "Abra Ajustes no iPhone.",
        "Toque em Tela e Brilho.",
        "Ajuste o controle de brilho.",
        "Se preferir, ajuste o brilho pela Central de Controle."
      ];
    }
    return [
      "Abra Configuracoes no celular.",
      "Toque em Tela ou Visor.",
      "Procure Brilho ou Nivel de brilho.",
      "Mova o controle ate a tela ficar confortavel.",
      "Se nao encontrar, use a busca dentro de Configuracoes e procure por brilho."
    ];
  }
  if (selectedTask === "wifi" && selectedDeviceType === "Celular") {
    if (brandSelect.value === "Apple") {
      return [
        "Abra Ajustes no iPhone.",
        "Toque em Wi-Fi.",
        "Ative o Wi-Fi, se estiver desligado.",
        "Toque no nome da sua rede.",
        "Se solicitado, digite a senha no iPhone e toque em Conectar."
      ];
    }
    return [
      "Abra o aplicativo Configurações do celular.",
      "Toque em Rede e internet ou Conexões.",
      "Escolha Wi-Fi e ligue a conexão.",
      "Toque no nome da sua rede.",
      "Se solicitado, digite a senha no próprio celular e toque em Conectar."
    ];
  }
  if (selectedTask === "text-size" && selectedDeviceType === "Celular") {
    if (brandSelect.value === "Apple") {
      return [
        "Abra Ajustes no iPhone.",
        "Toque em Tela e Brilho.",
        "Escolha Tamanho do Texto.",
        "Arraste o controle para aumentar as letras.",
        "Volte à tela inicial e confira se ficou confortável."
      ];
    }
    if (brandSelect.value === "Samsung") {
      return [
        "Abra Configurações no celular.",
        "Toque em Visor.",
        "Escolha Tamanho e estilo da fonte.",
        "Aumente o tamanho usando o controle na tela.",
        "Confira se as letras ficaram confortáveis."
      ];
    }
    return [
      "Abra o aplicativo Configurações do celular.",
      "Toque em Tela, Visor ou Acessibilidade.",
      "Escolha Tamanho da fonte ou Tamanho do texto.",
      "Aumente o tamanho usando o controle na tela.",
      "Volte à tela inicial e confira se ficou confortável."
    ];
  }
  if (selectedTask === "wifi") {
    return [
      "Abra Configurações no aparelho.",
      "Procure Rede, Conexão ou Internet.",
      "Escolha Wi-Fi ou rede sem fio.",
      "Selecione sua rede e siga as instruções na tela."
    ];
  }
  return [
    "Abra Configurações no aparelho.",
    "Procure Tela, Visor ou Acessibilidade.",
    "Escolha uma opção para ampliar texto ou imagem.",
    "Ajuste e confira se ficou confortável."
  ];
}

function renderGuideStep() {
  const stepCount = guideSteps.length;
  guideProgress.textContent = `Passo ${guideStepIndex + 1} de ${stepCount}`;
  guideInstruction.textContent = guideSteps[guideStepIndex];
  previousGuideStepButton.disabled = guideStepIndex === 0;
  nextGuideStepButton.textContent = guideStepIndex === stepCount - 1
    ? "Concluir"
    : "Próximo passo";
}

async function showGuide() {
  videoGenerationId += 1;
  generateVideoButton.disabled = false;
  generatedVideo.pause();
  const requestId = ++guideRequestId;
  guideStepIndex = 0;
  supportDetail.hidden = false;
  guidePanel.hidden = false;
  createVideoPanel.hidden = true;
  activeScreen = "guide";
  guideSource.textContent = "Preparando explicações. Se a IA estiver ativa, isso pode levar alguns minutos.";
  guideProgress.textContent = "";
  guideInstruction.textContent = "";
  previousGuideStepButton.disabled = true;
  nextGuideStepButton.disabled = true;
  let result;
  try {
    result = await getAssistanceScript();
  } catch (error) {
    if (requestId !== guideRequestId || activeScreen !== "guide") return;
    guideSource.textContent = error instanceof Error ? error.message : "Não foi possível gerar o roteiro.";
    return;
  }
  if (requestId !== guideRequestId || activeScreen !== "guide") return;
  guideSteps = result.steps;
  guideSource.textContent = result.source === "ollama" || result.source === "azure"
    ? "Dicas geradas por IA: podem conter erros. Confira os passos no manual do aparelho."
    : "";
  if (result.source !== "ollama" && result.source !== "azure") {
    console.warn("Roteiro local exibido; dicas de IA indisponíveis.");
  }
  nextGuideStepButton.disabled = false;
  renderGuideStep();
  speak(`Vamos juntos. ${guideSteps[0]}`);
}

function showVideoCreationPreview() {
  guideRequestId += 1;
  generatedVideo.pause();
  supportDetail.hidden = false;
  guidePanel.hidden = true;
  createVideoPanel.hidden = false;
  activeScreen = "create-video";
  videoGenerationStatus.textContent = "";
  generatedVideoArea.hidden = true;
  readCurrentScreen();
}

function getDeviceTypeFromCategory(category) {
  const normalized = normalizeText(category);
  if (normalized.includes("stream") || normalized.includes("filmes e series")) {
    return "Streaming";
  }
  if (normalized.includes("celular") || normalized.includes("smartphone") || normalized.includes("telefone")) {
    return "Celular";
  }
  return "";
}

function getCategoryLabel(category) {
  return category === "Streaming" ? "Filmes e séries" : category;
}

function createBrandIcon(brand, extraClass = "") {
  const iconMarks = {
    Apple: "A",
    Motorola: "M",
    Samsung: "S",
    Xiaomi: "mi",
    Netflix: "N",
    Globoplay: "G",
    "Prime Video": "prime",
    Max: "max",
    "Disney+": "D+",
    YouTube: "▶"
  };
  const icon = document.createElement("span");
  icon.className = `brand-icon ${extraClass}`.trim();
  icon.dataset.brand = brand;
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = iconMarks[brand] || brand.charAt(0).toUpperCase();
  return icon;
}

function renderDeviceSuggestions(results, query) {
  deviceAutocomplete.replaceChildren();
  const normalizedQuery = normalizeText(query);
  const isTextMatch = (result) => normalizedQuery.length >= 2
    && normalizeText(result.label).includes(normalizedQuery);
  const relevantResults = results
    .filter((result) => result.similarity >= 0.4 || isTextMatch(result))
    .sort((first, second) => Number(isTextMatch(second)) - Number(isTextMatch(first)));
  if (!relevantResults.length) {
    deviceAutocomplete.hidden = true;
    autocompleteStatus.textContent = "Nenhum celular ou aplicativo parecido encontrado.";
    return;
  }

  autocompleteStatus.textContent = "";
  for (const result of relevantResults) {
    const option = document.createElement("button");
    option.className = "autocomplete-option";
    option.type = "button";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");

    const icon = createBrandIcon(result.brand);
    const label = document.createElement("strong");
    label.textContent = result.label;
    const category = document.createElement("span");
    category.textContent = result.source === "Informado por usuário (não verificado)"
      ? `${getCategoryLabel(result.category)} · Informado por usuário, não verificado`
      : getCategoryLabel(result.category);
    const copy = document.createElement("span");
    copy.className = "autocomplete-copy";
    copy.append(label, category);
    option.append(icon, copy);
    option.addEventListener("click", () => {
      requestInput.value = result.label;
      deviceAutocomplete.hidden = true;
      deviceAutocomplete.replaceChildren();
      autocompleteStatus.textContent = "";
      showConfigurationForSuggestion(result);
    });
    deviceAutocomplete.append(option);
  }
  deviceAutocomplete.hidden = false;
}

async function searchDeviceSuggestions(query, requestId) {
  try {
    const response = await fetch(`/api/devices/suggest?q=${encodeURIComponent(query)}&limit=5`);
    if (!response.ok) {
      throw new Error(`Busca de celular ou aplicativo respondeu ${response.status}.`);
    }
    const data = await response.json();
    if (requestId !== autocompleteRequestId || query !== requestInput.value.trim()) {
      return;
    }
    renderDeviceSuggestions(data.results, query);
  } catch (error) {
    if (requestId !== autocompleteRequestId) {
      return;
    }
    deviceAutocomplete.hidden = true;
    deviceAutocomplete.replaceChildren();
    autocompleteStatus.textContent = "Busca indisponível. Toque em “Mais opções / Não encontrei” para escolher uma opção.";
  }
}

function scheduleDeviceSuggestions(query) {
  window.clearTimeout(autocompleteTimer);
  const requestId = ++autocompleteRequestId;
  const trimmedQuery = query.trim();
  deviceAutocomplete.hidden = true;
  deviceAutocomplete.replaceChildren();
  autocompleteStatus.textContent = "";

  if (trimmedQuery.length < 2) {
    return;
  }

  autocompleteTimer = window.setTimeout(() => {
    void searchDeviceSuggestions(trimmedQuery, requestId);
  }, 250);
}

function addSelectOption(select, value, label = value) {
  const existing = [...select.options].find(
    (option) => normalizeText(option.value) === normalizeText(value)
  );
  if (existing) {
    return existing.value;
  }
  const nextOption = [...select.options].find((option) =>
    option.value === "other"
    || option.value === "unknown"
    || (option.value && option.text.localeCompare(label, "pt-BR", { sensitivity: "base", numeric: true }) > 0)
  );
  select.add(new Option(label, value), nextOption || null);
  return value;
}

function applyDeviceSuggestion(suggestion) {
  const deviceType = getDeviceTypeFromCategory(suggestion.category);
  if (!deviceType || deviceType === "Streaming") {
    return;
  }
  selectedDeviceType = deviceType;
  deviceDetails.hidden = false;
  brandField.hidden = false;
  brandLabel.textContent = "Marca";
  modelField.hidden = false;
  confirmDeviceButton.textContent = "Confirmar celular";
  deviceTypeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.deviceType === deviceType));
  });
  fillBrandOptions(deviceType);
  const brandValue = addSelectOption(brandSelect, suggestion.brand);
  brandSelect.value = brandValue;
  fillModelOptions(brandValue);
  const modelValue = addSelectOption(modelSelect, suggestion.model);
  modelSelect.value = modelValue;
  otherBrandField.hidden = true;
  otherModelField.hidden = true;
  otherBrandInput.value = "";
  modelInput.value = "";
  unknownDevice = false;
  photoPicker.hidden = true;
}

function drawVideoSlide(context, width, height, index, total, instruction) {
  context.fillStyle = "#f4f7f5";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#214f43";
  context.fillRect(0, 0, width, 100);
  context.fillStyle = "#ffffff";
  context.font = "700 36px Arial";
  context.fillText("ConectaFácil IA", 50, 64);

  context.fillStyle = "#1c2b29";
  context.fillRect(65, 130, 365, 510);
  context.fillStyle = "#ffffff";
  context.fillRect(79, 145, 337, 480);
  context.fillStyle = "#1c2b29";
  context.font = "700 17px Arial";
  context.fillText("EXEMPLO DE TELA", 103, 180);

  const text = normalizeText(instruction);
  let heading = getSelectedTaskTitle();
  let detail = instruction;
  let control = "instruction";
  if (selectedTask === "wifi") {
    heading = "Wi-Fi";
    if (text.includes("senha")) {
      detail = "Senha da rede";
      control = "password";
    } else if (text.includes("rede") && (text.includes("nome") || text.includes("selecione"))) {
      detail = "Sua rede";
      control = "row";
    } else if (text.includes("ative") || text.includes("ligue")) {
      detail = "Wi-Fi";
      control = "switch";
    } else {
      detail = text.includes("ajustes") ? "Ajustes"
        : text.includes("configuracoes") ? "Configurações"
          : text.includes("conexoes") ? "Conexões" : "Wi-Fi";
      control = "row";
    }
  } else if (selectedTask === "bluetooth") {
    heading = "Bluetooth";
    detail = text.includes("parear") ? "Parear dispositivo"
      : text.includes("configuracoes") ? "Configurações"
        : text.includes("dispositivos conectados") ? "Dispositivos conectados" : "Bluetooth";
    control = text.includes("ative") ? "switch" : "row";
  } else if (selectedTask === "brightness" || selectedTask === "text-size") {
    heading = selectedTask === "brightness" ? "Brilho" : "Tamanho do texto";
    detail = text.includes("ajustes") ? "Ajustes"
      : text.includes("configuracoes") ? "Configurações"
        : text.includes("tela e brilho") ? "Tela e Brilho"
          : text.includes("visor") ? "Visor" : heading;
    control = /\b(ajuste|mova|aumente|arraste|controle)\b/.test(text) ? "slider" : "row";
  }

  context.fillStyle = "#23332f";
  context.font = "700 25px Arial";
  context.fillText(heading, 102, 235, 290);
  context.fillStyle = "#eef3f1";
  context.fillRect(101, 265, 293, control === "instruction" ? 205 : 105);
  context.fillStyle = "#23332f";
  context.font = "700 20px Arial";
  if (control === "instruction") {
    drawWrappedVideoText(context, detail, 118, 300, 260, 28);
  } else {
    context.fillText(detail, 118, 305, 260);
  }
  if (control === "switch") {
    context.fillStyle = "#3d9970";
    context.fillRect(305, 318, 64, 28);
    context.fillStyle = "#ffffff";
    context.beginPath();
    context.arc(354, 332, 10, 0, Math.PI * 2);
    context.fill();
  } else if (control === "slider") {
    context.fillStyle = "#a9c2b5";
    context.fillRect(120, 330, 245, 8);
    context.fillStyle = "#287455";
    context.beginPath();
    context.arc(290, 334, 13, 0, Math.PI * 2);
    context.fill();
  } else if (control === "password") {
    context.font = "24px Arial";
    context.fillText("••••••••", 118, 346);
  } else if (control === "row") {
    context.font = "700 28px Arial";
    context.fillText("›", 360, 312);
  }
  context.strokeStyle = "#df7700";
  context.lineWidth = 5;
  context.strokeRect(101, 265, 293, control === "instruction" ? 205 : 105);

  context.fillStyle = "#557d67";
  context.font = "700 26px Arial";
  context.fillText(`PASSO ${index + 1} DE ${total}`, 485, 175);
  context.fillStyle = "#596a63";
  context.font = "22px Arial";
  context.fillText(getDeviceSummary(), 485, 215, width - 535);
  context.fillStyle = "#193d34";
  context.font = "700 34px Arial";
  context.fillText(getSelectedTaskTitle(), 485, 265, width - 535);
  context.font = "32px Arial";
  drawWrappedVideoText(context, instruction, 485, 330, width - 535, 46);
  context.fillStyle = "#596a63";
  context.font = "22px Arial";
  context.fillText("Tela ilustrativa: a aparência pode variar.", 485, 625);
}

function drawWrappedVideoText(context, text, x, y, maxWidth, lineHeight) {
  let line = "";
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      context.fillText(line, x, y, maxWidth);
      y += lineHeight;
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) context.fillText(line, x, y, maxWidth);
}

function drawIphoneInstallSlide(context, width, height, index, total, instruction) {
  context.fillStyle = "#f4f7f5";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#214f43";
  context.fillRect(0, 0, width, 100);
  context.fillStyle = "#ffffff";
  context.font = "700 36px Arial";
  context.fillText("ConectaFácil IA", 50, 64);

  // A simplified illustration, not a screenshot or a replica of the device.
  context.fillStyle = "#1c2b29";
  context.fillRect(65, 130, 365, 510);
  context.fillStyle = index === 0 ? "#dce9f7" : "#ffffff";
  context.fillRect(79, 145, 337, 480);
  context.fillStyle = "#1c2b29";
  context.fillRect(190, 151, 110, 14);
  context.font = "700 16px Arial";
  context.fillText("9:41", 100, 175);

  const highlight = (x, y, w, h) => {
    context.strokeStyle = "#df7700";
    context.lineWidth = 6;
    context.strokeRect(x, y, w, h);
  };
  const button = (label, x, y, buttonWidth) => {
    context.fillStyle = "#e5f1ff";
    context.fillRect(x, y, buttonWidth, 48);
    context.fillStyle = "#075eb8";
    context.font = "700 21px Arial";
    context.fillText(label, x + 12, y + 31);
  };

  if (index === 0) {
    context.fillStyle = "#185bb5";
    context.fillRect(113, 226, 110, 110);
    context.fillStyle = "#ffffff";
    context.font = "700 32px Arial";
    context.fillText("App", 134, 275);
    context.font = "700 24px Arial";
    context.fillText("Store", 136, 307);
    context.fillStyle = "#23332f";
    context.font = "700 21px Arial";
    context.fillText("App Store", 113, 369);
    highlight(106, 219, 124, 124);
  } else {
    context.fillStyle = "#26362f";
    context.font = "700 30px Arial";
    context.fillText(index === 1 ? "Buscar" : "App Store", 100, 215);
    context.fillStyle = "#edf0f3";
    context.fillRect(100, 238, 295, 52);
    context.fillStyle = "#50615a";
    context.font = "20px Arial";
    context.fillText(index === 1 ? "Nome do aplicativo" : "Aplicativo exemplo", 114, 271);
    if (index === 1) {
      highlight(96, 234, 303, 60);
      context.font = "20px Arial";
      context.fillText("Digite o nome e procure.", 101, 335);
      button("Buscar", 273, 540, 110);
    } else {
      context.fillStyle = "#6b9fbb";
      context.fillRect(105, 320, 72, 72);
      context.fillStyle = "#ffffff";
      context.font = "700 20px Arial";
      context.fillText("App", 122, 363);
      context.fillStyle = "#23332f";
      context.font = "700 20px Arial";
      context.fillText("Aplicativo", 190, 342);
      context.font = "18px Arial";
      context.fillText("exemplo", 190, 366);
      button(index === 4 ? "Abrir" : "Obter", 277, 335, 100);
      if (index === 2 || index === 4) {
        highlight(273, 331, 108, 56);
      }
      if (index === 3) {
        context.fillStyle = "#f3f5f5";
        context.fillRect(100, 417, 295, 160);
        context.fillStyle = "#23332f";
        context.font = "700 19px Arial";
        context.fillText("Confirmar instalação", 120, 454);
        context.font = "18px Arial";
        context.fillText("Botão lateral: 2 toques", 120, 488);
        context.fillText("Face ID ou senha", 120, 513);
        highlight(96, 413, 303, 168);
      }
    }
  }

  context.fillStyle = "#557d67";
  context.font = "700 26px Arial";
  context.fillText(`PASSO ${index + 1} DE ${total}`, 485, 175);
  context.fillStyle = "#193d34";
  context.font = "700 36px Arial";
  context.fillText("Baixar um aplicativo", 485, 235);
  context.font = "32px Arial";
  drawWrappedVideoText(context, instruction, 485, 310, width - 540, 46);
  context.fillStyle = "#596a63";
  context.font = "22px Arial";
  context.fillText("Telas ilustrativas: a aparência pode variar.", 485, 590);
  context.fillText("Nunca compartilhe sua senha.", 485, 625);
}

function getVideoFormats() {
  if (typeof MediaRecorder.isTypeSupported !== "function") {
    return [{ mimeType: "", separateNarration: false }];
  }
  const video = document.createElement("video");
  const formats = [
    {
      mimeType: "video/webm;codecs=vp8,opus",
      playbackType: 'video/webm;codecs="vp8,opus"',
      separateNarration: false
    },
    {
      mimeType: "video/mp4",
      playbackType: "video/mp4",
      separateNarration: false
    },
    {
      mimeType: "video/mp4;codecs=avc1",
      playbackType: 'video/mp4;codecs="avc1.42E01E"',
      separateNarration: true
    }
  ];
  return formats.filter((format) => MediaRecorder.isTypeSupported(format.mimeType)
    && video.canPlayType(format.playbackType));
}

async function canPlayRecordedFormat(format, audioContext) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (!context) return false;
  const stream = canvas.captureStream(10);
  let oscillator;
  let recorder;
  let redrawTimer;
  let objectUrl;
  let oscillatorStarted = false;
  let video;
  let audioSource;
  let analyser;
  let silentGain;
  try {
    if (!format.separateNarration) {
      const audioDestination = audioContext.createMediaStreamDestination();
      audioDestination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
      oscillator = audioContext.createOscillator();
      oscillator.connect(audioDestination);
    }
    recorder = new MediaRecorder(stream, format.mimeType ? { mimeType: format.mimeType } : undefined);
    const chunks = [];
    recorder.addEventListener("dataavailable", (event) => {
      if (event.data.size) chunks.push(event.data);
    });
    const finished = new Promise((resolve) => {
      recorder.addEventListener("stop", () => resolve(true), { once: true });
      recorder.addEventListener("error", () => resolve(false), { once: true });
    });
    if (oscillator) {
      oscillator.start();
      oscillatorStarted = true;
    }
    recorder.start();
    let frame = 0;
    const draw = () => {
      context.fillStyle = frame++ % 2 ? "#ffffff" : "#000000";
      context.fillRect(0, 0, canvas.width, canvas.height);
    };
    draw();
    redrawTimer = window.setInterval(draw, 100);
    await new Promise((resolve) => window.setTimeout(resolve, 1600));
    window.clearInterval(redrawTimer);
    redrawTimer = null;
    if (recorder.state !== "recording") {
      console.warn("A gravação de teste terminou antes do esperado.");
      return false;
    }
    recorder.stop();
    const completed = await Promise.race([
      finished,
      new Promise((resolve) => window.setTimeout(() => resolve(false), 5000))
    ]);
    if (!completed) {
      console.warn("A gravação de teste não foi concluída.");
      return false;
    }
    const blob = new Blob(chunks, { type: recorder.mimeType });
    video = document.createElement("video");
    if (!blob.size) return false;
    objectUrl = URL.createObjectURL(blob);
    const playable = await new Promise((resolve) => {
      const timeout = window.setTimeout(() => resolve(false), 5000);
      video.addEventListener("loadedmetadata", () => {
        window.clearTimeout(timeout);
        resolve(video.videoWidth > 0 && video.videoHeight > 0);
      }, { once: true });
      video.addEventListener("error", () => {
        window.clearTimeout(timeout);
        resolve(false);
      }, { once: true });
      video.src = objectUrl;
      video.load();
    });
    if (!playable) return false;
    if (format.separateNarration) return true;

    audioSource = audioContext.createMediaElementSource(video);
    analyser = audioContext.createAnalyser();
    silentGain = audioContext.createGain();
    silentGain.gain.value = 0;
    audioSource.connect(analyser).connect(silentGain).connect(audioContext.destination);
    const started = await Promise.race([
      video.play().then(() => true),
      new Promise((resolve) => window.setTimeout(() => resolve(false), 5000))
    ]);
    if (!started) return false;
    const samples = new Uint8Array(analyser.fftSize);
    for (let attempt = 0; attempt < 8; attempt += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 50));
      analyser.getByteTimeDomainData(samples);
      if (samples.some((sample) => Math.abs(sample - 128) > 2)) return true;
    }
    return false;
  } catch (error) {
    console.warn("Não foi possível testar o formato de vídeo com áudio.", error);
    return false;
  } finally {
    if (redrawTimer) window.clearInterval(redrawTimer);
    if (recorder && recorder.state === "recording") recorder.stop();
    if (oscillatorStarted) oscillator.stop();
    if (oscillator) oscillator.disconnect();
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    if (audioSource) audioSource.disconnect();
    if (analyser) analyser.disconnect();
    if (silentGain) silentGain.disconnect();
    stream.getTracks().forEach((track) => track.stop());
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

function synchronizeVideoNarration(video, audioContext, buffers, durations) {
  const gain = audioContext.createGain();
  gain.connect(audioContext.destination);
  let sources = [];
  let version = 0;

  function stopNarration() {
    version += 1;
    for (const source of sources) {
      source.stop();
      source.disconnect();
    }
    sources = [];
  }

  function updateVolume() {
    gain.gain.value = video.muted ? 0 : video.volume;
  }

  async function startNarration() {
    stopNarration();
    const requestVersion = version;
    if (video.paused || video.seeking || video.ended) return;
    try {
      await audioContext.resume();
      if (requestVersion !== version || video.paused || video.seeking || video.ended) return;
      const position = video.currentTime;
      const rate = video.playbackRate;
      let sceneStart = 0.1;
      for (let index = 0; index < buffers.length; index += 1) {
        const buffer = buffers[index];
        const offset = Math.max(0, position - sceneStart);
        if (offset < buffer.duration) {
          const source = audioContext.createBufferSource();
          source.buffer = buffer;
          source.playbackRate.value = rate;
          source.connect(gain);
          source.start(audioContext.currentTime + Math.max(0, (sceneStart - position) / rate), offset);
          sources.push(source);
        }
        sceneStart += durations[index];
      }
    } catch (error) {
      console.error("Não foi possível reproduzir a narração.", error);
      video.pause();
      videoGenerationStatus.textContent = "Não foi possível reproduzir a narração do vídeo.";
    }
  }

  const start = () => { void startNarration(); };
  const startEvents = ["playing", "seeked", "ratechange"];
  const stopEvents = ["pause", "waiting", "seeking", "ended"];
  startEvents.forEach((event) => video.addEventListener(event, start));
  stopEvents.forEach((event) => video.addEventListener(event, stopNarration));
  video.addEventListener("volumechange", updateVolume);
  updateVolume();

  return () => {
    startEvents.forEach((event) => video.removeEventListener(event, start));
    stopEvents.forEach((event) => video.removeEventListener(event, stopNarration));
    video.removeEventListener("volumechange", updateVolume);
    stopNarration();
    gain.disconnect();
    audioContext.close().catch((error) => console.error("Não foi possível fechar o áudio do vídeo.", error));
  };
}

async function getAssistanceScript() {
  const baseSteps = getGuideSteps();
  const device = getSelectedDeviceDetails();
  const payload = {
    task: getSelectedTaskTitle(),
    device_type: selectedDeviceType,
    brand: device.brand,
    model: device.model,
    steps: baseSteps,
    generate_new: selectedTask === "custom"
  };
  const key = JSON.stringify(payload);
  if (cachedScript?.key === key) return cachedScript.result;
  if (pendingScript?.key === key) return pendingScript.promise;

  const request = { key };
  request.promise = (async () => {
    try {
      const scriptResponse = await fetch("/api/ai/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!scriptResponse.ok) {
        if (payload.generate_new && scriptResponse.status === 422) {
          throw new Error("Não foi possível identificar o assunto. Reformule o pedido sem informar dados pessoais.");
        }
        if (payload.generate_new) throw new Error("Não foi possível gerar o roteiro no Azure. Tente novamente.");
        throw new Error(`API de roteiro respondeu ${scriptResponse.status}.`);
      }
      const result = await scriptResponse.json();
      if (!Array.isArray(result.steps) || !result.steps.length
          || !result.steps.every((step) => typeof step === "string" && step.trim())) {
        throw new Error("A API retornou um roteiro inválido.");
      }
      if (payload.generate_new && result.source !== "azure") {
        throw new Error("Não foi possível gerar o roteiro no Azure. Tente novamente.");
      }
      if ((result.source === "ollama" || result.source === "azure") && pendingScript === request) {
        cachedScript = { key, result };
      }
      return result;
    } catch (error) {
      console.error("Não foi possível gerar as dicas de IA.", error);
      if (payload.generate_new) throw error;
      return { source: "local", steps: baseSteps };
    } finally {
      if (pendingScript === request) pendingScript = null;
    }
  })();
  pendingScript = request;
  return request.promise;
}

async function createAiVideoAssets() {
  const illustratedInstall = isIphone17() && selectedTask === "install-app";
  const result = await getAssistanceScript();
  const steps = result.steps;
  const scriptSource = result.source === "ollama" || result.source === "azure"
    ? "modelo IA"
    : "roteiros revisados";

  let plan = null;
  try {
    const planResponse = await fetch("/api/media/video-plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        task: getSelectedTaskTitle(),
        script: steps
      })
    });
    if (planResponse.ok) {
      plan = await planResponse.json();
    }
  } catch (error) {
    // The browser can still assemble a local video from the fallback scene duration.
  }

  return {
    steps,
    scriptSource,
    plan,
    illustratedInstall
  };
}

async function generateLocalVideo() {
  if (typeof MediaRecorder === "undefined"
      || typeof HTMLCanvasElement.prototype.captureStream !== "function") {
    videoGenerationStatus.textContent = "Este navegador não permite gerar o vídeo. Use o guia passo a passo.";
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  const context = canvas.getContext("2d");
  if (!context) {
    videoGenerationStatus.textContent = "Não foi possível preparar o vídeo neste navegador.";
    return;
  }
  const videoFormats = getVideoFormats();
  if (!videoFormats.length) {
    videoGenerationStatus.textContent = "Este navegador não permite reproduzir o vídeo com narração. Use outro navegador ou o guia passo a passo.";
    return;
  }

  generateVideoButton.disabled = true;
  const generationId = ++videoGenerationId;
  clearGeneratedVideo();
  videoGenerationStatus.textContent = "Preparando roteiro. Se a IA estiver ativa, esta etapa pode levar alguns minutos.";
  let audioContext;
  let stream;
  let recorder;
  let recordingError = null;
  const chunks = [];

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      throw new Error("Este navegador não permite gravar narração.");
    }
    audioContext = new AudioContextClass();
    await audioContext.resume();
    if (audioContext.state !== "running") {
      throw new Error("Não foi possível ativar o áudio do navegador.");
    }

    let videoFormat;
    for (const format of videoFormats) {
      const playable = await canPlayRecordedFormat(format, audioContext);
      if (generationId !== videoGenerationId) return;
      if (playable) {
        videoFormat = format;
        break;
      }
      console.warn("Um formato de vídeo não passou no teste de reprodução.");
    }
    if (!videoFormat) {
      throw new Error("Este navegador não permite reproduzir o vídeo com narração.");
    }

    const assets = await createAiVideoAssets();
    if (generationId !== videoGenerationId) return;
    const scenes = assets.plan?.scenes || assets.steps.map((caption, index) => ({
      scene: index + 1,
      caption,
      narration: caption,
      duration_seconds: 3.2
    }));
    const narrationBuffers = [];
    for (let index = 0; index < scenes.length; index += 1) {
      if (generationId !== videoGenerationId) return;
      videoGenerationStatus.textContent = `Preparando narração: passo ${index + 1} de ${scenes.length}.`;
      const response = await fetch("/api/media/narration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: scenes[index].narration || scenes[index].caption })
      });
      if (!response.ok) {
        throw new Error(response.status === 429
          ? "A voz está ocupada."
          : "Não foi possível preparar a narração.");
      }
      narrationBuffers.push(await audioContext.decodeAudioData(await response.arrayBuffer()));
    }
    if (generationId !== videoGenerationId) return;

    const audioDestination = audioContext.createMediaStreamDestination();
    stream = canvas.captureStream(2);
    if (!videoFormat.separateNarration) {
      audioDestination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
    }
    recorder = new MediaRecorder(stream, videoFormat.mimeType ? { mimeType: videoFormat.mimeType } : undefined);
    const recordingFinished = new Promise((resolve) => {
      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size) {
          chunks.push(event.data);
        }
      });
      recorder.addEventListener("error", (event) => {
        recordingError = event.error || new Error("Falha na gravação do vídeo.");
      }, { once: true });
      recorder.addEventListener("stop", () => {
        resolve(new Blob(chunks, { type: recorder.mimeType || "video/webm" }));
      }, { once: true });
    });

    const sceneDurations = [];
    recorder.start();
    for (let index = 0; index < scenes.length; index += 1) {
      if (generationId !== videoGenerationId) return;
      const scene = scenes[index];
      const drawScene = () => {
        if (assets.illustratedInstall) {
          drawIphoneInstallSlide(context, canvas.width, canvas.height, index, scenes.length, scene.caption);
        } else {
          drawVideoSlide(context, canvas.width, canvas.height, index, scenes.length, scene.caption);
        }
      };
      drawScene();
      videoGenerationStatus.textContent = `Criando vídeo: passo ${index + 1} de ${scenes.length}.`;
      const source = audioContext.createBufferSource();
      source.buffer = narrationBuffers[index];
      source.connect(audioDestination);
      source.start(audioContext.currentTime + 0.1);
      const durationSeconds = Math.max(
        narrationBuffers[index].duration + 0.6,
        assets.illustratedInstall ? 7 : scene.duration_seconds || 3.2
      );
      sceneDurations.push(durationSeconds);
      const redrawTimer = window.setInterval(drawScene, 250);
      try {
        await new Promise((resolve) => window.setTimeout(
          resolve,
          Math.ceil((durationSeconds
            + (videoFormat.separateNarration && index === scenes.length - 1 ? 0.6 : 0)) * 1000)
        ));
      } finally {
        window.clearInterval(redrawTimer);
        source.disconnect();
      }
    }
    if (generationId !== videoGenerationId) return;
    recorder.stop();

    const blob = await recordingFinished;
    if (generationId !== videoGenerationId) return;
    if (recordingError) {
      throw recordingError;
    }
    if (!blob.size) {
      throw new Error("O navegador não produziu dados para o vídeo.");
    }

    if (generatedVideoUrl) {
      URL.revokeObjectURL(generatedVideoUrl);
    }
    generatedVideoUrl = URL.createObjectURL(blob);
    generatedVideo.src = generatedVideoUrl;
    generatedVideo.load();
    await new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error("O navegador não conseguiu abrir o vídeo."));
      }, 15000);
      const cleanup = () => {
        window.clearTimeout(timeout);
        generatedVideo.removeEventListener("loadedmetadata", onLoaded);
        generatedVideo.removeEventListener("error", onError);
      };
      const onLoaded = () => {
        cleanup();
        if (!generatedVideo.videoWidth || !generatedVideo.videoHeight) {
          reject(new Error("O arquivo não contém imagens de vídeo."));
        } else {
          resolve();
        }
      };
      const onError = () => {
        cleanup();
        reject(new Error("O navegador não conseguiu reproduzir o vídeo."));
      };
      generatedVideo.addEventListener("loadedmetadata", onLoaded);
      generatedVideo.addEventListener("error", onError);
    });
    if (generationId !== videoGenerationId) return;
    if (videoFormat.separateNarration) {
      cleanupVideoNarration = synchronizeVideoNarration(
        generatedVideo, audioContext, narrationBuffers, sceneDurations
      );
      audioContext = null;
    }
    generatedVideoArea.hidden = false;
    const sourceNotice = assets.scriptSource === "modelo IA"
      ? "Vídeo com dicas geradas por IA. Elas podem conter erros; confira os passos no manual do aparelho."
      : "Vídeo preparado com os roteiros revisados.";
    videoGenerationStatus.textContent = sourceNotice + (videoFormat.separateNarration
      ? " A narração é reproduzida separadamente nesta aplicação."
      : "");
  } catch (error) {
    if (generationId !== videoGenerationId) return;
    console.error("Erro ao gerar o vídeo.", error);
    clearGeneratedVideo();
    videoGenerationStatus.textContent = error instanceof Error
      ? `${error.message} Tente novamente ou use o guia passo a passo.`
      : "Não foi possível gerar o vídeo. Tente novamente ou use o guia passo a passo.";
  } finally {
    if (recorder && recorder.state === "recording") {
      recorder.stop();
    }
    if (stream) stream.getTracks().forEach((track) => track.stop());
    if (audioContext) await audioContext.close();
    if (generationId === videoGenerationId) generateVideoButton.disabled = false;
  }
}

function normalizeText(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function readTaskStorage(key) {
  const stored = JSON.parse(localStorage.getItem(key) || "{}");
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    throw new TypeError("Formato inválido para o histórico de configurações.");
  }
  return stored;
}

function isValidRecentTask(task) {
  return task && typeof task.title === "string" && task.title.trim()
    && typeof task.taskId === "string" && (!task.taskId || taskCatalog[task.taskId]);
}

function importRecentTasks(category) {
  const prefix = `${normalizeText(category)}|`;
  const imported = [];
  const seen = new Set();
  const add = (task) => {
    const key = normalizeText(task.title);
    if (!seen.has(key)) {
      seen.add(key);
      imported.push(task);
    }
  };

  const recent = readTaskStorage(legacyRecentTasksStorageKey);
  for (const [device, tasks] of Object.entries(recent)) {
    if (!device.startsWith(prefix)) continue;
    if (!Array.isArray(tasks) || !tasks.every(isValidRecentTask)) {
      throw new TypeError("Formato inválido para o histórico anterior.");
    }
    tasks.forEach(add);
  }

  const custom = readTaskStorage(legacyCustomTasksStorageKey);
  for (const [device, tasks] of Object.entries(custom)) {
    if (!device.startsWith(prefix)) continue;
    if (!Array.isArray(tasks) || !tasks.every((title) => typeof title === "string" && title.trim())) {
      throw new TypeError("Formato inválido para as consultas anteriores.");
    }
    [...tasks].reverse().forEach((title) => add({ title, taskId: "" }));
  }

  const rankings = readTaskStorage(legacyTaskRankingStorageKey);
  for (const [device, ranking] of Object.entries(rankings)) {
    if (!device.startsWith(prefix)) continue;
    if (!ranking || typeof ranking !== "object" || Array.isArray(ranking)) {
      throw new TypeError("Formato inválido para as escolhas anteriores.");
    }
    for (const [taskId, count] of Object.entries(ranking)) {
      if (taskCatalog[taskId] && Number.isSafeInteger(count) && count > 0) {
        add({ title: taskCatalog[taskId].title, taskId });
      }
    }
  }
  return imported.slice(0, 8);
}

function readRecentTasks() {
  recentTasksReadFailed = false;
  try {
    const stored = readTaskStorage(recentTasksStorageKey);
    let tasks = stored[selectedDeviceType];
    if (tasks === undefined) {
      tasks = importRecentTasks(selectedDeviceType);
      stored[selectedDeviceType] = tasks;
      localStorage.setItem(recentTasksStorageKey, JSON.stringify(stored));
    }
    if (!Array.isArray(tasks) || !tasks.every(isValidRecentTask)) {
      throw new TypeError("Formato inválido para o histórico desta categoria.");
    }
    return tasks.slice(0, 8);
  } catch (error) {
    recentTasksReadFailed = true;
    return [];
  }
}

function recordRecentTask(title, taskId = "") {
  const tasks = readRecentTasks();
  if (recentTasksReadFailed) return false;
  try {
    const stored = readTaskStorage(recentTasksStorageKey);
    stored[selectedDeviceType] = [
      { title, taskId },
      ...tasks.filter((task) => normalizeText(task.title) !== normalizeText(title))
    ].slice(0, 8);
    localStorage.setItem(recentTasksStorageKey, JSON.stringify(stored));
    return true;
  } catch (error) {
    return false;
  }
}

function getRecommendedTaskIds() {
  if (selectedDeviceType === "Celular") {
    if (isIphone17()) {
      return ["install-app", "wifi", "text-size", "brightness"];
    }
    return brandSelect.value === "Apple"
      ? ["wifi", "text-size", "brightness"]
      : window.conectafacilKnowledgeBase.recommendedTaskIds;
  }
  return [];
}

function renderConfigurationTaskOptions() {
  const requestId = ++taskOptionsRequestId;
  const category = selectedDeviceType;
  const titles = [
    ...getRecommendedTaskIds().map((taskId) => taskCatalog[taskId].title),
    ...(additionalRecommendationsByDeviceType[category] || []).map((task) => task.title)
  ];
  configurationTaskOptions.replaceChildren(...titles.map((title) => new Option(title)));
  fetch(`/api/ai/topics?category=${encodeURIComponent(category)}`)
    .then((response) => {
      if (!response.ok) throw new Error(`Lista de assuntos respondeu ${response.status}.`);
      return response.json();
    })
    .then((data) => {
      if (requestId !== taskOptionsRequestId || activeScreen !== "configuration" || selectedDeviceType !== category) return;
      if (!Array.isArray(data.topics) || !data.topics.every((title) => typeof title === "string" && title.trim())) {
        throw new Error("A API retornou uma lista de assuntos inválida.");
      }
      const seen = new Set();
      const options = [...titles, ...data.topics].filter((title) => {
        const key = normalizeText(title);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      configurationTaskOptions.replaceChildren(...options.map((title) => new Option(title)));
    })
    .catch((error) => {
      if (requestId !== taskOptionsRequestId || activeScreen !== "configuration" || selectedDeviceType !== category) return;
      console.error("Não foi possível carregar os assuntos para configuração.", error);
      statusMessage.textContent = `${statusMessage.textContent} Não foi possível carregar todos os assuntos sugeridos.`.trim();
    });
}

function getGuideSource() {
  if (selectedDeviceType !== "Celular") {
    return null;
  }
  const sources = taskCatalog[selectedTask]?.sources;
  return sources?.[brandSelect.value]
    || (brandSelect.value === "Apple" ? null : sources?.android)
    || null;
}

function renderPopularTasks() {
  const tasks = readRecentTasks();
  popularSection.hidden = !tasks.length && !recentTasksReadFailed;
  popularTitle.textContent = selectedDeviceType === "Celular"
    ? "Últimas configurações para celular"
    : "Últimas configurações para aplicativos";
  popularHint.textContent = recentTasksReadFailed
    ? "O histórico local desta categoria não está disponível."
    : "";

  popularList.replaceChildren();

  for (const recentTask of tasks) {
    const taskId = recentTask.taskId;
    const task = taskId ? taskCatalog[taskId] : {
      title: recentTask.title,
      description: "Consulta salva neste navegador",
      icon: "↻"
    };
    const button = document.createElement("button");
    button.className = "popular-item";
    button.type = "button";
    button.dataset.task = taskId || "custom";
    button.setAttribute("aria-pressed", String(taskId
      ? selectedTask === taskId
      : selectedTask === "custom" && customTaskTitle === task.title));

    const icon = document.createElement("span");
    icon.className = `item-icon ${taskId === "wifi" ? "wifi-icon" : "text-icon"}`;
    icon.setAttribute("aria-hidden", "true");
    if (taskId === "wifi") {
      icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 9a14 14 0 0 1 18 0M6.5 12.5a9 9 0 0 1 11 0M10 16a3.5 3.5 0 0 1 4 0"></path><circle cx="12" cy="19" r="1" class="wifi-dot"></circle></svg>';
    } else {
      icon.textContent = task.icon || "?";
    }

    const copy = document.createElement("span");
    copy.className = "item-copy";
    const title = document.createElement("strong");
    title.textContent = task.title;
    const description = document.createElement("small");
    description.textContent = task.description;
    copy.append(title, description);

    const arrow = document.createElement("span");
    arrow.className = "item-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "›";

    button.append(icon, copy, arrow);
    button.addEventListener("click", () => {
      if (taskId) {
        chooseTask(taskId);
      } else {
        chooseCustomTask(task.title);
      }
    });
    popularList.append(button);
  }
}

function getDeviceChoiceKey(device) {
  return [device.category, device.brand, device.model || "unknown"].map(normalizeText).join("|");
}

function readDeviceRanking() {
  try {
    const stored = JSON.parse(localStorage.getItem(deviceRankingStorageKey) || "{}");
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
      deviceRankingReadFailed = true;
      return {};
    }

    deviceRankingReadFailed = false;
    return Object.fromEntries(
      Object.entries(stored).filter(([, count]) => Number.isSafeInteger(count) && count > 0)
    );
  } catch (error) {
    deviceRankingReadFailed = true;
    return {};
  }
}

function createPopularDeviceButton(device) {
  const button = document.createElement("button");
  button.className = "popular-item";
  button.type = "button";
  const deviceName = device.category === "Streaming"
    ? getStreamingDisplayName(device.brand)
    : [device.brand, device.model].filter(Boolean).join(" ");
  button.setAttribute("aria-label", `${getCategoryLabel(device.category)}: ${deviceName}`);

  const icon = createBrandIcon(device.brand, "device-popular-icon");

  const copy = document.createElement("span");
  copy.className = "item-copy";
  const title = document.createElement("strong");
  title.textContent = deviceName;
  const category = document.createElement("span");
  category.className = "popular-device-category";
  category.textContent = getCategoryLabel(device.category);
  copy.append(title, category);

  const arrow = document.createElement("span");
  arrow.className = "item-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "›";
  button.append(icon, copy, arrow);

  button.addEventListener("click", () => {
    showConfigurationForSuggestion(device);
  });
  return button;
}

function renderPopularDevices() {
  const ranking = readDeviceRanking();
  const hasUsage = Object.keys(ranking).length > 0;
  const devices = [];

  for (const deviceType of ["Celular", "Streaming"]) {
    const sortedDevices = [...popularDevicesByType[deviceType]].sort((first, second) => {
      return (ranking[getDeviceChoiceKey(second)] || 0) - (ranking[getDeviceChoiceKey(first)] || 0);
    });
    devices.push(...sortedDevices.slice(0, 3));
  }

  popularDevices.replaceChildren(...devices.map(createPopularDeviceButton));
  popularDeviceHint.textContent = deviceRankingReadFailed
    ? "Não foi possível carregar o histórico. Exibindo as sugestões do catálogo demonstrativo."
    : hasUsage
      ? ""
      : "Sugestões iniciais do catálogo demonstrativo; a ordem pode mudar conforme as escolhas.";
}

function recordDeviceChoice() {
  const { brand, model } = getSelectedDeviceDetails();
  if (!brand
      || (selectedDeviceType !== "Streaming" && !model)
      || brand === "unknown"
      || model === "unknown") {
    return true;
  }

  const ranking = readDeviceRanking();
  if (deviceRankingReadFailed) {
    return false;
  }

  const device = { category: selectedDeviceType, brand, model: model || "" };
  const key = getDeviceChoiceKey(device);
  ranking[key] = (ranking[key] || 0) + 1;

  try {
    localStorage.setItem(deviceRankingStorageKey, JSON.stringify(ranking));
    return true;
  } catch (error) {
    return false;
  }
}

async function registerSelectedDevice() {
  const { brand, model } = getSelectedDeviceDetails();
  if (!brand || brand === "unknown"
      || (selectedDeviceType === "Celular" && (!model || model === "unknown"))) {
    return true;
  }
  try {
    const response = await fetch("/api/devices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: selectedDeviceType, brand, model })
    });
    if (!response.ok) throw new Error(`Catálogo respondeu ${response.status}.`);
    return true;
  } catch (error) {
    console.error("Não foi possível registrar o aparelho no catálogo.", error);
    return false;
  }
}

function chooseTask(taskId) {
  const task = taskCatalog[taskId];
  if (!task) {
    return;
  }
  if (deviceConfirmed && !getRecommendedTaskIds().includes(taskId)) {
    statusMessage.textContent = "Esta configuração recente não possui guia cadastrado para o aparelho escolhido.";
    speak(statusMessage.textContent);
    return;
  }

  selectedTask = taskId;
  customTaskTitle = "";
  configurationRequestInput.value = "";
  const recorded = recordRecentTask(task.title, taskId);
  if (deviceConfirmed) {
    showSupportScreen();
    if (!recorded) {
      statusMessage.textContent = "A escolha foi recebida, mas as sugestões não puderam ser atualizadas.";
    }
    return;
  }

  if (selectedDeviceType) {
    showDeviceScreen(taskId);
    if (!recorded) {
      statusMessage.textContent = "A escolha foi recebida, mas as sugestões não puderam ser atualizadas.";
    }
    return;
  }

  renderPopularTasks();
  statusMessage.textContent = recorded
    ? `Você escolheu: ${task.title}. Agora escolha Celular ou Filmes e séries.`
    : "A escolha foi recebida, mas as sugestões não puderam ser atualizadas.";
  speak(statusMessage.textContent);
}

function chooseCustomTask(taskTitle) {
  let title = taskTitle.trim();
  if (!title) {
    return;
  }
  const normalizedTitle = normalizeText(title);
  const taskId = getRecommendedTaskIds().find(
    (id) => normalizeText(taskCatalog[id].title) === normalizedTitle
  );
  if (taskId) {
    chooseTask(taskId);
    return;
  }
  if (isIphone17()
      && /\b(baixar|instalar|download)\b/.test(normalizedTitle)
      && /\b(app|aplicativo|aplicativos|apps)\b/.test(normalizedTitle)) {
    chooseTask("install-app");
    return;
  }
  const knownTopic = (additionalRecommendationsByDeviceType[selectedDeviceType] || [])
    .find((task) => normalizeText(task.title) === normalizedTitle);
  if (knownTopic) title = knownTopic.title;
  selectedTask = "custom";
  customTaskTitle = title;
  configurationRequestInput.value = title;
  const saved = recordRecentTask(title);
  showSupportScreen();
  if (!saved) statusMessage.textContent = "Consulta recebida, mas não foi possível guardá-la neste navegador.";
}

requestInput.addEventListener("input", () => {
  scheduleDeviceSuggestions(requestInput.value);
});

requestForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = requestInput.value.trim();

  if (!text) {
    statusMessage.textContent = "Digite o nome do celular ou do aplicativo, como iPhone ou Netflix.";
    requestInput.focus();
    return;
  }

  statusMessage.textContent = "Escolha um celular ou aplicativo na lista ou toque em “Mais opções / Não encontrei”.";
  speak(statusMessage.textContent);
});

configurationRequestForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const taskTitle = configurationRequestInput.value.trim();
  if (!taskTitle) {
    statusMessage.textContent = "Escreva o que deseja configurar.";
    configurationRequestInput.focus();
    return;
  }

  chooseCustomTask(taskTitle);
});

document.querySelector("#show-explore").addEventListener("click", () => {
  scheduleDeviceSuggestions("");
  selectedDeviceType = "";
  deviceTypeButtons.forEach((button) => button.setAttribute("aria-pressed", "false"));
  showExploreScreen();
});

deviceTypeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedTask = "";
    deviceConfirmed = false;
    selectedDeviceType = button.dataset.deviceType;
    deviceTypeButtons.forEach((typeButton) => {
      typeButton.setAttribute("aria-pressed", String(typeButton === button));
    });
    showDeviceScreen(selectedTask);
  });
});

brandSelect.addEventListener("change", () => {
  const isStreaming = selectedDeviceType === "Streaming";
  otherBrandField.hidden = brandSelect.value !== "other";
  otherBrandInput.value = "";
  if (!isStreaming) {
    fillModelOptions(brandSelect.value);
  }
  modelField.hidden = isStreaming || !brandSelect.value || brandSelect.value === "unknown";
  otherModelField.hidden = true;
  unknownDevice = !isStreaming
    && (brandSelect.value === "unknown" || devicePhotoInput.files.length > 0);
  updatePhotoPicker();
});

modelSelect.addEventListener("change", () => {
  otherModelField.hidden = modelSelect.value !== "other";
  modelInput.value = "";
  unknownDevice = brandSelect.value === "unknown"
    || modelSelect.value === "unknown"
    || devicePhotoInput.files.length > 0;
  updatePhotoPicker();
});

devicePhotoInput.addEventListener("change", () => {
  const [file] = devicePhotoInput.files;
  if (!file) {
    return;
  }
  if (!file.type.startsWith("image/")) {
    devicePhotoInput.value = "";
    statusMessage.textContent = "Escolha um arquivo de imagem.";
    return;
  }

  if (photoUrl) {
    URL.revokeObjectURL(photoUrl);
  }
  photoUrl = URL.createObjectURL(file);
  photoPreviewImage.src = photoUrl;
  photoPreview.hidden = false;
  unknownDevice = true;
  updatePhotoPicker();
  statusMessage.textContent = "Foto selecionada. Ela não foi enviada.";
});

removePhotoButton.addEventListener("click", () => {
  clearPhoto();
  statusMessage.textContent = "Foto removida.";
});

confirmDeviceButton.addEventListener("click", async () => {
  if (!selectedDeviceType) {
    statusMessage.textContent = "Escolha Celular ou Filmes e séries.";
    deviceTypeButtons[0].focus();
    return;
  }
  if (!brandSelect.value) {
    statusMessage.textContent = selectedDeviceType === "Streaming"
      ? "Escolha o aplicativo."
      : "Escolha a marca.";
    brandSelect.focus();
    return;
  }
  if (brandSelect.value === "other" && !otherBrandInput.value.trim() && !unknownDevice) {
    statusMessage.textContent = "Digite o nome do aplicativo.";
    otherBrandInput.focus();
    return;
  }
  if (selectedDeviceType !== "Streaming" && brandSelect.value !== "unknown" && !modelSelect.value && !unknownDevice) {
    statusMessage.textContent = "Escolha o modelo.";
    modelSelect.focus();
    return;
  }
  if (selectedDeviceType !== "Streaming" && modelSelect.value === "other" && !modelInput.value.trim() && !unknownDevice) {
    statusMessage.textContent = "Digite o modelo.";
    modelInput.focus();
    return;
  }

  const deviceRecorded = recordDeviceChoice();
  const selectedCategory = selectedDeviceType;
  const selectedDetails = getSelectedDeviceDetails();
  confirmDeviceButton.disabled = true;
  statusMessage.textContent = "Atualizando o catálogo de aparelhos...";
  const catalogRecorded = await registerSelectedDevice();
  confirmDeviceButton.disabled = false;
  const currentDetails = getSelectedDeviceDetails();
  if (activeScreen !== "device"
      || selectedCategory !== selectedDeviceType
      || selectedDetails.brand !== currentDetails.brand
      || selectedDetails.model !== currentDetails.model) return;
  deviceConfirmed = true;
  const message = !catalogRecorded
    ? "Seleção confirmada, mas não foi possível atualizar o catálogo de aparelhos."
    : !deviceRecorded
      ? "Seleção confirmada, mas não foi possível atualizar a ordem dos mais buscados."
      : "";
  showConfigurationScreen(message);
});

document.querySelector("#back-to-welcome").addEventListener("click", showWelcomeScreen);
document.querySelector("#back-to-explore").addEventListener("click", () => {
  deviceConfirmed = false;
  selectedTask = "";
  showExploreScreen();
});
document.querySelector("#back-to-model").addEventListener("click", returnToModelScreen);
document.querySelector("#new-consultation").addEventListener("click", showWelcomeScreen);
document.querySelector("#guide-option").addEventListener("click", showGuide);
document.querySelector("#create-video-option").addEventListener("click", showVideoCreationPreview);
generateVideoButton.addEventListener("click", generateLocalVideo);

previousGuideStepButton.addEventListener("click", () => {
  if (guideStepIndex === 0) {
    return;
  }
  guideStepIndex -= 1;
  renderGuideStep();
  speak(guideSteps[guideStepIndex]);
});

nextGuideStepButton.addEventListener("click", () => {
  if (guideStepIndex === guideSteps.length - 1) {
    supportDetail.hidden = true;
    activeScreen = "support";
    statusMessage.textContent = "Guia concluído. Você pode escolher outra opção.";
    speak("Guia concluído. Você pode escolher outra opção.");
    return;
  }
  guideStepIndex += 1;
  renderGuideStep();
  speak(guideSteps[guideStepIndex]);
});

voiceToggle.addEventListener("click", () => setMuted(!muted));

function getSpeechRecognitionConstructor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

async function setupSpeechRecognition() {
  const SpeechRecognitionConstructor = getSpeechRecognitionConstructor();

  if (!SpeechRecognitionConstructor
      || !("processLocally" in SpeechRecognitionConstructor.prototype)
      || typeof SpeechRecognitionConstructor.available !== "function") {
    microphoneButton.disabled = true;
    microphoneHint.textContent = "Fala local indisponível. Digite o nome do celular ou aplicativo.";
    return;
  }

  try {
    const availability = await SpeechRecognitionConstructor.available({
      langs: ["pt-BR"],
      processLocally: true
    });

    if (availability !== "available") {
      microphoneButton.disabled = true;
      microphoneHint.textContent = "Fala local indisponível. Digite o nome do celular ou aplicativo.";
      return;
    }
  } catch (error) {
    microphoneButton.disabled = true;
    microphoneHint.textContent = "Não foi possível ativar a fala. Digite o nome do celular ou aplicativo.";
    return;
  }

  recognition = new SpeechRecognitionConstructor();
  recognition.lang = "pt-BR";
  recognition.processLocally = true;
  recognition.continuous = false;
  recognition.interimResults = false;
  microphoneButton.disabled = false;
  microphoneHint.textContent = "Fale seu pedido.";

  microphoneButton.setAttribute("aria-label", "Falar nome do celular ou aplicativo");
  microphoneButton.addEventListener("click", () => {
    statusMessage.textContent = "Diga o nome do celular ou aplicativo que quer configurar.";
    try {
      recognition.start();
    } catch (error) {
      statusMessage.textContent = "Não foi possível iniciar o microfone. Você pode digitar o nome.";
    }
  });

  recognition.addEventListener("result", (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript;
    if (!transcript) {
      statusMessage.textContent = "Não consegui entender. Você pode falar novamente ou digitar o nome.";
      return;
    }

    requestInput.value = transcript;
    selectedTask = "";
    scheduleDeviceSuggestions(transcript);
    statusMessage.textContent = "Busca realizada. Escolha uma sugestão para continuar.";
    speak(`Eu entendi: ${transcript}. Confira as sugestões.`);
  });

  recognition.addEventListener("error", (event) => {
    const message = event.error === "not-allowed"
        ? "Microfone bloqueado. Digite o nome do celular ou aplicativo."
        : "Não reconheci. Tente novamente ou digite o nome.";
    statusMessage.textContent = message;
    speak(message);
  });
}

voiceToggle.setAttribute("aria-pressed", String(muted));
voiceToggleLabel.textContent = muted ? "Ativar voz" : "Silenciar voz";
voiceToggle.setAttribute("aria-label", muted ? "Ativar voz" : "Silenciar voz");
renderPopularTasks();
void setupSpeechRecognition();
window.setTimeout(readCurrentScreen, 250);
