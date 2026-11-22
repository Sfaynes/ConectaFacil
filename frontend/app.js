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
  "TV": [
    { category: "TV", brand: "LG", model: "OLED" },
    { category: "TV", brand: "Samsung", model: "Crystal UHD" },
    { category: "TV", brand: "Sony", model: "Bravia" },
    { category: "TV", brand: "LG", model: "QNED" },
    { category: "TV", brand: "Samsung", model: "QLED" },
    { category: "TV", brand: "TCL", model: "QLED" }
  ]
};

const taskRankingStorageKey = "conectafacil.device-task-choices.v1";
const deviceRankingStorageKey = "conectafacil.device-choices.v1";
const voicePreferenceKey = "conectafacil.voice-muted.v1";
const requestForm = document.querySelector("#request-form");
const requestInput = document.querySelector("#request-text");
const microphoneButton = document.querySelector("#speak-request");
const microphoneHint = document.querySelector("#microphone-hint");
const statusMessage = document.querySelector("#status-message");
const popularList = document.querySelector("#popular-list");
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
const configurationDeviceLabel = document.querySelector("#configuration-device-label");
const deviceAutocomplete = document.querySelector("#device-autocomplete");
const autocompleteStatus = document.querySelector("#autocomplete-status");
const selectedTaskLabel = document.querySelector("#selected-task-label");
const selectedDeviceLabel = document.querySelector("#selected-device-label");
const deviceTypeButtons = document.querySelectorAll(".device-type-button");
const deviceDetails = document.querySelector("#device-details");
const deviceCategoryField = document.querySelector("#device-category-field");
const deviceCategorySelect = document.querySelector("#device-category-select");
const brandField = document.querySelector("#brand-field");
const brandSelect = document.querySelector("#brand-select");
const otherBrandField = document.querySelector("#other-brand-field");
const otherBrandInput = document.querySelector("#other-brand-input");
const modelField = document.querySelector("#model-field");
const modelSelect = document.querySelector("#model-select");
const otherModelField = document.querySelector("#other-model-field");
const modelInput = document.querySelector("#model-input");
const unknownDeviceButton = document.querySelector("#unknown-device");
const photoPicker = document.querySelector("#photo-picker");
const devicePhotoInput = document.querySelector("#device-photo");
const photoPreview = document.querySelector("#photo-preview");
const photoPreviewImage = document.querySelector("#photo-preview-image");
const removePhotoButton = document.querySelector("#remove-photo");
const supportDetail = document.querySelector("#support-detail");
const searchVideoOption = document.querySelector("#search-video-option");
const guidePanel = document.querySelector("#guide-panel");
const guideProgress = document.querySelector("#guide-progress");
const guideInstruction = document.querySelector("#guide-instruction");
const guideSourceLink = document.querySelector("#guide-source-link");
const previousGuideStepButton = document.querySelector("#previous-guide-step");
const nextGuideStepButton = document.querySelector("#next-guide-step");
const createVideoPanel = document.querySelector("#create-video-panel");
const generateVideoButton = document.querySelector("#generate-video");
const videoGenerationStatus = document.querySelector("#video-generation-status");
const generatedVideoArea = document.querySelector("#generated-video-area");
const generatedVideo = document.querySelector("#generated-video");
const videoDownloadLink = document.querySelector("#video-download-link");

let muted = readMutedPreference();
let recognition = null;
let selectedTask = "";
let customTaskTitle = "";
let selectedDeviceType = "";
let needsDeviceCategory = false;
let deviceConfirmed = false;
let unknownDevice = false;
let activeScreen = "welcome";
let photoUrl = "";
let generatedVideoUrl = "";
let deviceRankingReadFailed = false;
let taskRankingReadFailed = false;
let autocompleteTimer = 0;
let autocompleteRequestId = 0;
let guideSteps = [];
let guideStepIndex = 0;

const brandsByDeviceType = {
  "Celular": ["Apple", "Motorola", "Samsung", "Xiaomi"],
  "TV": ["LG", "Philips", "Samsung", "Sony", "TCL"],
  "Geladeira": ["Brastemp", "Consul", "Electrolux", "LG", "Samsung"],
  "Micro-ondas": ["Brastemp", "Electrolux", "Midea", "Panasonic", "Philco"],
  "Máquina de lavar": ["Brastemp", "Consul", "Electrolux", "LG", "Samsung"],
  "Ar-condicionado": ["Daikin", "Gree", "LG", "Midea", "Samsung"],
  "Notebook": ["Acer", "Apple", "ASUS", "Dell", "Lenovo", "Samsung"],
  "Tablet": ["Apple", "Lenovo", "Samsung", "Xiaomi"],
  "Roteador": ["D-Link", "Intelbras", "Mercusys", "TP-Link", "Xiaomi"],
  "Impressora": ["Brother", "Canon", "Epson", "HP"],
  "Outro tipo": []
};

const modelsByDeviceType = {
  "Celular": {
    Apple: ["iPhone SE", "iPhone (outra linha)"],
    Motorola: ["Moto G", "Edge", "Razr"],
    Samsung: ["Galaxy A", "Galaxy S", "Galaxy M", "Galaxy Z"],
    Xiaomi: ["Redmi", "POCO", "Xiaomi (outra linha)"]
  },
  "TV": {
    LG: ["Smart TV LED", "OLED", "QNED"],
    Philips: ["Smart TV", "Ambilight"],
    Samsung: ["Crystal UHD", "QLED", "Neo QLED"],
    Sony: ["Bravia"],
    TCL: ["Smart TV LED", "QLED"]
  },
  "Geladeira": { default: ["Frost Free duplex", "Inverse", "Side by Side"] },
  "Micro-ondas": { default: ["20 L", "27 L", "30 L", "32 L"] },
  "Máquina de lavar": { default: ["8 kg", "11 kg", "12 kg", "Front load"] },
  "Ar-condicionado": { default: ["Split 9.000 BTU/h", "Split 12.000 BTU/h", "Inverter 18.000 BTU/h"] },
  "Notebook": { default: ["Inspiron", "IdeaPad", "Aspire", "MacBook", "Galaxy Book"] },
  "Tablet": { default: ["iPad", "Galaxy Tab A", "Galaxy Tab S", "Lenovo Tab", "Xiaomi Pad"] },
  "Roteador": { default: ["Wi-Fi 5", "Wi-Fi 6", "Mesh"] },
  "Impressora": { default: ["Tanque de tinta", "Jato de tinta", "Laser"] },
  "Outro tipo": { default: [] }
};

const additionalRecommendationsByDeviceType = {
  "TV": [
    { title: "Instalar aplicativos", description: "Adicionar apps de streaming à TV", icon: "App" },
    { title: "Ajustar imagem e som", description: "Alterar modo de imagem ou áudio", icon: "AV" }
  ],
  "Geladeira": [
    { title: "Ajustar a temperatura", description: "Regular o refrigerador e o freezer", icon: "T" },
    { title: "Usar água e gelo", description: "Configurar o dispenser, quando disponível", icon: "Ag" },
    { title: "Resolver problemas de refrigeração", description: "Verificar se está gelando ou congelando demais", icon: "?" }
  ],
  "Micro-ondas": [
    { title: "Ajustar o relógio", description: "Configurar a hora no painel", icon: "Hr" },
    { title: "Definir potência e tempo", description: "Aquecer alimentos com os ajustes desejados", icon: "P" },
    { title: "Usar o descongelamento", description: "Selecionar a função de descongelar", icon: "D" }
  ],
  "Máquina de lavar": [
    { title: "Escolher um ciclo de lavagem", description: "Selecionar o programa para as roupas", icon: "C" },
    { title: "Limpar o filtro de fiapos", description: "Fazer a limpeza recomendada da lavadora", icon: "F" },
    { title: "Resolver falha de drenagem ou centrifugação", description: "Verificar problemas comuns da lavadora", icon: "?" }
  ],
  "Ar-condicionado": [
    { title: "Ajustar modo e temperatura", description: "Selecionar resfriar, aquecer ou ventilar", icon: "T" },
    { title: "Limpar o filtro de ar", description: "Fazer a limpeza periódica do filtro", icon: "F" },
    { title: "Conectar ao Wi-Fi ou aplicativo", description: "Para modelos com conexão inteligente", icon: "Wi" }
  ],
  "Notebook": [
    { title: "Conectar ao Wi-Fi", description: "Entrar na rede de internet", icon: "Wi" },
    { title: "Aumentar o texto e ajustar o brilho", description: "Deixar a tela mais confortável", icon: "Aa" },
    { title: "Conectar um acessório Bluetooth", description: "Parear fone, mouse ou teclado", icon: "BT" }
  ],
  "Tablet": [
    { title: "Conectar ao Wi-Fi", description: "Entrar na rede de internet", icon: "Wi" },
    { title: "Aumentar o tamanho das letras", description: "Deixar a leitura mais confortável", icon: "Aa" },
    { title: "Ajustar o brilho da tela", description: "Deixar a tela mais clara ou escura", icon: "Br" }
  ],
  "Roteador": [
    { title: "Alterar nome ou senha do Wi-Fi", description: "Personalizar os dados da rede", icon: "Wi" },
    { title: "Conectar aparelhos à rede", description: "Adicionar celular, TV ou computador", icon: "N" },
    { title: "Resolver falhas de conexão", description: "Verificar a internet e reiniciar a rede", icon: "?" }
  ],
  "Impressora": [
    { title: "Conectar a impressora ao Wi-Fi", description: "Configurar a rede sem fio", icon: "Wi" },
    { title: "Imprimir ou digitalizar", description: "Começar a usar as funções da impressora", icon: "Im" },
    { title: "Resolver impressora offline", description: "Verificar conexão, papel ou tinta", icon: "?" }
  ],
  "Outro tipo": [
    { title: "Conectar ao Wi-Fi", description: "Conectar o aparelho à internet", icon: "Wi" },
    { title: "Ajustar as funções principais", description: "Encontrar opções importantes no menu", icon: "A" },
    { title: "Encontrar um manual ou tutorial", description: "Buscar ajuda para o aparelho selecionado", icon: "?" }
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
  speak("Qual aparelho você quer configurar? Digite o nome ou modelo, como iPhone ou TV LG, ou toque em mais opções.");
}

function readExploreScreen(message = "") {
  const prompt = "Escolha TV, celular ou outro aparelho. Abaixo há sugestões de celulares e TVs.";
  speak(message ? `${message} ${prompt}` : prompt);
}

function readConfigurationScreen() {
  speak(`${getDeviceSummary()}. Escreva o que deseja configurar ou escolha uma das sugestões para este aparelho.`);
}

function getSelectedTaskTitle() {
  return selectedTask === "custom"
    ? customTaskTitle
    : taskCatalog[selectedTask]?.title || "";
}

function readDeviceScreen() {
  const taskName = getSelectedTaskTitle();
  const taskPrompt = taskName ? `Você escolheu ${taskName}.` : "";
  if (needsDeviceCategory && !selectedDeviceType) {
    speak(`${taskPrompt} Escolha primeiro a categoria do produto.`);
    return;
  }
  const devicePrompt = selectedDeviceType ? `Aparelho: ${selectedDeviceType}.` : "";
  speak(`${taskPrompt} ${devicePrompt} Informe a marca e o modelo, ou escolha uma foto se não souber.`);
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
    speak("Crie um vídeo ilustrado e legendado com os passos selecionados. Ele será montado neste navegador e não terá narração gravada.");
  } else {
    readWelcome();
  }
}

function showDeviceScreen(taskId) {
  const deviceType = selectedDeviceType;
  if (!deviceType && !needsDeviceCategory) {
    statusMessage.textContent = "Escolha Celular, TV ou Outro para continuar.";
    speak(statusMessage.textContent);
    deviceTypeButtons[0].focus();
    return false;
  }

  scheduleDeviceSuggestions("");
  selectedTask = taskId || selectedTask;
  selectedDeviceType = needsDeviceCategory ? "" : deviceType;
  document.querySelector("#device-title").textContent = needsDeviceCategory
    ? "Qual o tipo de produto?"
    : "Qual a marca e o modelo?";
  selectedTaskLabel.textContent = selectedTask
    ? `${getSelectedTaskTitle()} · ${selectedDeviceType || "Escolha a categoria"}`
    : selectedDeviceType ? `Aparelho: ${selectedDeviceType}` : "";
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
  deviceCategoryField.hidden = !needsDeviceCategory;
  deviceCategorySelect.value = "";
  brandField.hidden = needsDeviceCategory;
  modelField.hidden = true;
  unknownDeviceButton.hidden = needsDeviceCategory;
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

function showWelcomeScreen() {
  exploreScreen.hidden = true;
  configurationScreen.hidden = true;
  deviceScreen.hidden = true;
  supportScreen.hidden = true;
  welcomeScreen.hidden = false;
  activeScreen = "welcome";
  selectedTask = "";
  customTaskTitle = "";
  selectedDeviceType = "";
  needsDeviceCategory = false;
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
  exploreTitle.textContent = "Escolha uma categoria ou aparelho";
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
  renderPopularTasks();
  statusMessage.textContent = message;
  document.querySelector("#configuration-title").focus();
  readConfigurationScreen();
}

function showConfigurationForSuggestion(suggestion) {
  scheduleDeviceSuggestions("");
  selectedDeviceType = getDeviceTypeFromCategory(suggestion.category);
  fillBrandOptions(selectedDeviceType);
  fillModelOptions("");
  applyDeviceSuggestion(suggestion);
  deviceConfirmed = true;
  const message = recordDeviceChoice()
    ? ""
    : "Aparelho selecionado, mas não foi possível atualizar a ordem dos mais buscados.";
  showConfigurationScreen(message);
  if (message) speak(message);
}

function fillBrandOptions(deviceType) {
  brandSelect.replaceChildren(new Option("Escolha a marca", ""));
  for (const brand of brandsByDeviceType[deviceType] || []) {
    brandSelect.add(new Option(brand, brand));
  }
  brandSelect.add(new Option("Outra marca", "other"));
  brandSelect.add(new Option("Não sei", "unknown"));
}

function fillModelOptions(brand) {
  modelSelect.replaceChildren(new Option("Escolha o modelo", ""));
  const deviceModels = modelsByDeviceType[selectedDeviceType] || {};
  const models = deviceModels[brand] || deviceModels.default || [];
  for (const model of models) {
    modelSelect.add(new Option(model, model));
  }
  modelSelect.add(new Option("Outro modelo", "other"));
  modelSelect.add(new Option("Não sei", "unknown"));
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

function getDeviceSummary() {
  const { brand, model } = getSelectedDeviceDetails();
  const details = [brand, model].filter((value) => value && value !== "unknown");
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
    model: modelSelect.value === "other" ? modelInput.value.trim() : modelSelect.value
  };
}

function getSelectedDeviceName() {
  const { brand, model } = getSelectedDeviceDetails();
  const details = [brand, model].filter((value) => value && value !== "unknown");
  return details.join(" ") || selectedDeviceType;
}

function getVideoSearchUrl() {
  const { brand, model } = getSelectedDeviceDetails();
  const query = [
    getSelectedTaskTitle(),
    selectedDeviceType,
    brand,
    model
  ].filter((value) => value && value !== "unknown").join(" ");
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

function showSupportScreen() {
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

function returnToConfigurationScreen() {
  supportScreen.hidden = true;
  configurationScreen.hidden = false;
  activeScreen = "configuration";
  statusMessage.textContent = "";
  configurationDeviceLabel.textContent = getDeviceSummary();
  document.querySelector("#configuration-title").focus();
  readConfigurationScreen();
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
  if (selectedTask === "custom") {
    return [
      "Confirme a categoria, a marca e o modelo do aparelho.",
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
  if (selectedTask === "wifi" && selectedDeviceType === "TV") {
    if (brandSelect.value === "Samsung") {
      return [
        "No controle remoto, pressione Início e abra Configurações.",
        "Escolha Geral e depois Rede.",
        "Abra Configurações de rede.",
        "Escolha Sem fio e selecione o nome da sua rede.",
        "Se solicitado, digite a senha na TV e confirme."
      ];
    }
    return [
      "No controle remoto, abra Configurações.",
      "Escolha Rede ou Conexão.",
      "Abra Configurações de rede e escolha Sem fio ou Wi-Fi.",
      "Selecione o nome da sua rede.",
      "Se solicitado, digite a senha na TV e confirme."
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
  if (selectedTask === "text-size" && selectedDeviceType === "TV") {
    if (brandSelect.value === "Samsung") {
      return [
        "No controle remoto, abra Configurações.",
        "Escolha Geral e depois Acessibilidade.",
        "Procure Ampliação ou opções de legenda.",
        "Ative o recurso desejado.",
        "Volte ao programa e confira o resultado."
      ];
    }
    return [
      "No controle remoto, abra Configurações.",
      "Procure Acessibilidade.",
      "Escolha a opção de ampliar texto, zoom ou legenda.",
      "Ative o recurso e ajuste o tamanho, se houver essa opção.",
      "Volte ao programa e confira o resultado."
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
  const source = getGuideSource();
  guideSourceLink.hidden = !source;
  if (source) {
    guideSourceLink.href = source.url;
    guideSourceLink.textContent = `Fonte oficial: ${source.label}`;
  } else {
    guideSourceLink.removeAttribute("href");
    guideSourceLink.textContent = "";
  }
  previousGuideStepButton.disabled = guideStepIndex === 0;
  nextGuideStepButton.textContent = guideStepIndex === stepCount - 1
    ? "Concluir"
    : "Próximo passo";
}

function showGuide() {
  guideSteps = getGuideSteps();
  guideStepIndex = 0;
  supportDetail.hidden = false;
  guidePanel.hidden = false;
  createVideoPanel.hidden = true;
  activeScreen = "guide";
  renderGuideStep();
  speak(`Vamos juntos. ${guideSteps[0]}`);
}

function showVideoCreationPreview() {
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
  if (normalized.includes("tv") || normalized.includes("televis")) {
    return "TV";
  }
  if (normalized.includes("celular") || normalized.includes("smartphone") || normalized.includes("telefone")) {
    return "Celular";
  }
  return "Outro aparelho";
}

function renderDeviceSuggestions(results) {
  deviceAutocomplete.replaceChildren();
  const relevantResults = results.filter((result) => result.similarity >= 0.4);
  if (!relevantResults.length) {
    deviceAutocomplete.hidden = true;
    autocompleteStatus.textContent = "Nenhum aparelho parecido encontrado.";
    return;
  }

  autocompleteStatus.textContent = "";
  for (const result of relevantResults) {
    const option = document.createElement("button");
    option.className = "autocomplete-option";
    option.type = "button";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");

    const label = document.createElement("strong");
    label.textContent = result.label;
    const category = document.createElement("span");
    category.textContent = result.category;
    option.append(label, category);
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
      throw new Error(`Busca de aparelho respondeu ${response.status}.`);
    }
    const data = await response.json();
    if (requestId !== autocompleteRequestId || query !== requestInput.value.trim()) {
      return;
    }
    renderDeviceSuggestions(data.results);
  } catch (error) {
    if (requestId !== autocompleteRequestId) {
      return;
    }
    deviceAutocomplete.hidden = true;
    deviceAutocomplete.replaceChildren();
    autocompleteStatus.textContent = "Busca indisponível. Toque em “Mais opções / Não encontrei” para escolher o aparelho.";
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
  select.add(new Option(label, value));
  return value;
}

function applyDeviceSuggestion(suggestion) {
  const deviceType = getDeviceTypeFromCategory(suggestion.category);
  needsDeviceCategory = false;
  selectedDeviceType = deviceType;
  deviceDetails.hidden = false;
  deviceCategoryField.hidden = true;
  deviceCategorySelect.value = "";
  brandField.hidden = false;
  modelField.hidden = false;
  unknownDeviceButton.hidden = false;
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
  context.fillRect(0, 0, width, 112);
  context.fillStyle = "#ffffff";
  context.font = "700 36px Arial";
  context.fillText("ConectaFácil IA", 64, 70);

  context.fillStyle = "#596a63";
  context.font = "24px Arial";
  context.fillText(getDeviceSummary(), 64, 150, width - 128);
  context.fillStyle = "#557d67";
  context.font = "700 26px Arial";
  context.fillText(`PASSO ${index + 1} DE ${total}`, 64, 180);
  context.fillStyle = "#193d34";
  context.font = "700 42px Arial";
  context.fillText(getSelectedTaskTitle(), 64, 238, width - 128);

  context.fillStyle = "#d7e8dd";
  context.beginPath();
  context.arc(width / 2, 390, 88, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#214f43";
  context.textAlign = "center";
  context.font = "700 58px Arial";
  context.fillText(selectedTask === "wifi" ? "Wi-Fi" : "Aa", width / 2, 410);
  context.textAlign = "start";

  context.fillStyle = "#ffffff";
  context.fillRect(48, 490, width - 96, 170);
  context.fillStyle = "#23332f";
  context.font = "700 34px Arial";
  const words = instruction.split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > width - 160 && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) {
    lines.push(line);
  }
  lines.slice(0, 3).forEach((text, lineIndex) => {
    context.fillText(text, 80, 550 + lineIndex * 42);
  });
  context.fillStyle = "#596a63";
  context.font = "20px Arial";
  context.fillText("Cena ilustrativa", 80, 695);
}

function getVideoFormat() {
  if (typeof MediaRecorder.isTypeSupported !== "function") {
    return { mimeType: "", extension: "webm" };
  }
  const formats = [
    { mimeType: "video/mp4", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp8", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" }
  ];
  return formats.find((format) => MediaRecorder.isTypeSupported(format.mimeType))
    || { mimeType: "", extension: "webm" };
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

  generateVideoButton.disabled = true;
  generatedVideoArea.hidden = true;
  videoGenerationStatus.textContent = "Montando vídeo com os passos selecionados...";
  speak("Montando um vídeo legendado com os passos. A narração não será incluída no arquivo.");
  const stream = canvas.captureStream(2);
  const videoFormat = getVideoFormat();
  let recorder;
  let recordingError = null;
  const chunks = [];

  try {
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

    const steps = getGuideSteps();
    recorder.start();
    for (let index = 0; index < steps.length; index += 1) {
      drawVideoSlide(context, canvas.width, canvas.height, index, steps.length, steps[index]);
      videoGenerationStatus.textContent = `Criando vídeo: passo ${index + 1} de ${steps.length}.`;
      speak(steps[index]);
      await new Promise((resolve) => window.setTimeout(resolve, 2200));
    }
    recorder.stop();

    const blob = await recordingFinished;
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
    videoDownloadLink.href = generatedVideoUrl;
    videoDownloadLink.download = `conectafacil-${selectedTask}.${videoFormat.extension}`;
    generatedVideoArea.hidden = false;
    const durationSeconds = Math.round(steps.length * 2.2);
    videoGenerationStatus.textContent = `Vídeo ${videoFormat.extension.toUpperCase()} criado (${durationSeconds} segundos). Você pode assistir ou baixar.`;
  } catch (error) {
    videoGenerationStatus.textContent = "Não foi possível gerar o vídeo. Tente novamente ou use o guia passo a passo.";
  } finally {
    if (recorder && recorder.state === "recording") {
      recorder.stop();
    }
    stream.getTracks().forEach((track) => track.stop());
    generateVideoButton.disabled = false;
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

function readRanking() {
  taskRankingReadFailed = false;
  try {
    const stored = JSON.parse(localStorage.getItem(taskRankingStorageKey) || "{}");
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
      throw new TypeError("Formato invalido para o historico de tarefas.");
    }
    const deviceRanking = stored[getCurrentTaskRankingKey()] || {};
    if (typeof deviceRanking !== "object" || Array.isArray(deviceRanking)) {
      throw new TypeError("Formato invalido para as escolhas deste aparelho.");
    }
    const ranking = {};

    for (const taskId of Object.keys(taskCatalog)) {
      const count = deviceRanking[taskId];
      ranking[taskId] = Number.isSafeInteger(count) && count > 0 ? count : 0;
    }

    return ranking;
  } catch (error) {
    taskRankingReadFailed = true;
    return Object.fromEntries(Object.keys(taskCatalog).map((taskId) => [taskId, 0]));
  }
}

function getCurrentTaskRankingKey() {
  const { brand, model } = getSelectedDeviceDetails();
  return getDeviceChoiceKey({
    category: selectedDeviceType,
    brand: brand || "unknown",
    model: model || "unknown"
  });
}

function getRecommendedTaskIds() {
  if (selectedDeviceType === "Celular") {
    return brandSelect.value === "Apple"
      ? ["wifi", "text-size", "brightness"]
      : window.conectafacilKnowledgeBase.recommendedTaskIds;
  }
  if (selectedDeviceType === "TV") {
    return ["wifi"];
  }
  return [];
}

function getGuideSource() {
  if (selectedDeviceType !== "Celular" || brandSelect.value === "Apple") {
    return null;
  }
  const sources = taskCatalog[selectedTask]?.sources;
  return sources?.[brandSelect.value] || sources?.android || null;
}

function renderPopularTasks() {
  const ranking = readRanking();
  const taskIds = getRecommendedTaskIds();
  const taskOptions = [
    ...taskIds.map((taskId) => ({ ...taskCatalog[taskId], taskId })),
    ...(additionalRecommendationsByDeviceType[selectedDeviceType] || [])
  ];
  const deviceName = getSelectedDeviceName();
  const sortedTasks = taskOptions.sort((first, second) => {
    return (ranking[second.taskId] || 0) - (ranking[first.taskId] || 0);
  });

  popularTitle.textContent = deviceName
    ? `Mais usados para ${deviceName}`
    : "Mais usados";
  popularHint.textContent = taskRankingReadFailed
    ? "O histórico local deste aparelho não está disponível."
    : "";

  popularList.replaceChildren();

  for (const task of sortedTasks) {
    const taskId = task.taskId;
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
  return [device.category, device.brand, device.model].map(normalizeText).join("|");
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
  button.setAttribute("aria-label", `${device.category}: ${device.brand} ${device.model}`);

  const icon = document.createElement("span");
  icon.className = "item-icon device-popular-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = device.category === "TV" ? "TV" : "Cel";

  const copy = document.createElement("span");
  copy.className = "item-copy";
  const title = document.createElement("strong");
  title.textContent = `${device.brand} ${device.model}`;
  const category = document.createElement("span");
  category.className = "popular-device-category";
  category.textContent = device.category;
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

  for (const deviceType of ["Celular", "TV"]) {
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
  if (!brand || !model || brand === "unknown" || model === "unknown") {
    return true;
  }

  const ranking = readDeviceRanking();
  if (deviceRankingReadFailed) {
    return false;
  }

  const device = { category: selectedDeviceType, brand, model };
  const key = getDeviceChoiceKey(device);
  ranking[key] = (ranking[key] || 0) + 1;

  try {
    localStorage.setItem(deviceRankingStorageKey, JSON.stringify(ranking));
    return true;
  } catch (error) {
    return false;
  }
}

function recordTaskChoice(taskId) {
  try {
    const stored = JSON.parse(localStorage.getItem(taskRankingStorageKey) || "{}");
    if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
      throw new TypeError("Formato invalido para o historico de tarefas.");
    }
    const key = getCurrentTaskRankingKey();
    const savedRanking = stored[key];
    if (savedRanking !== undefined && (
      typeof savedRanking !== "object" || savedRanking === null || Array.isArray(savedRanking)
    )) {
      throw new TypeError("Formato invalido para as escolhas deste aparelho.");
    }
    const ranking = savedRanking || {};
    ranking[taskId] = Number.isSafeInteger(ranking[taskId]) && ranking[taskId] > 0
      ? ranking[taskId] + 1
      : 1;
    stored[key] = ranking;
    localStorage.setItem(taskRankingStorageKey, JSON.stringify(stored));
    return true;
  } catch (error) {
    taskRankingReadFailed = true;
    return false;
  }
}

function chooseTask(taskId) {
  const task = taskCatalog[taskId];
  if (!task) {
    return;
  }

  selectedTask = taskId;
  customTaskTitle = "";
  configurationRequestInput.value = "";
  const recorded = recordTaskChoice(taskId);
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
    ? `Você escolheu: ${task.title}. Agora selecione Celular, TV ou Outro.`
    : "A escolha foi recebida, mas as sugestões não puderam ser atualizadas.";
  speak(statusMessage.textContent);
}

function chooseCustomTask(taskTitle) {
  const title = taskTitle.trim();
  if (!title) {
    return;
  }
  selectedTask = "custom";
  customTaskTitle = title;
  configurationRequestInput.value = title;
  showSupportScreen();
}

requestInput.addEventListener("input", () => {
  scheduleDeviceSuggestions(requestInput.value);
});

requestForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = requestInput.value.trim();

  if (!text) {
    statusMessage.textContent = "Digite o nome ou modelo do aparelho, como iPhone ou TV LG.";
    requestInput.focus();
    return;
  }

  statusMessage.textContent = "Escolha um aparelho na lista de sugestões ou toque em “Mais opções / Não encontrei”.";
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
  needsDeviceCategory = false;
  deviceTypeButtons.forEach((button) => button.setAttribute("aria-pressed", "false"));
  showExploreScreen();
});

deviceTypeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedTask = "";
    deviceConfirmed = false;
    needsDeviceCategory = button.dataset.deviceType === "Outro aparelho";
    selectedDeviceType = needsDeviceCategory ? "" : button.dataset.deviceType;
    deviceTypeButtons.forEach((typeButton) => {
      typeButton.setAttribute("aria-pressed", String(typeButton === button));
    });
    showDeviceScreen(selectedTask);
  });
});

deviceCategorySelect.addEventListener("change", () => {
  selectedDeviceType = deviceCategorySelect.value;
  document.querySelector("#device-title").textContent = selectedDeviceType
    ? "Qual a marca e o modelo?"
    : "Qual o tipo de produto?";
  selectedTaskLabel.textContent = selectedTask
    ? `${getSelectedTaskTitle()} · ${selectedDeviceType || "Escolha a categoria"}`
    : selectedDeviceType ? `Aparelho: ${selectedDeviceType}` : "";
  brandSelect.value = "";
  modelSelect.value = "";
  otherBrandInput.value = "";
  modelInput.value = "";
  otherBrandField.hidden = true;
  otherModelField.hidden = true;
  brandField.hidden = !selectedDeviceType;
  modelField.hidden = true;
  unknownDeviceButton.hidden = !selectedDeviceType;
  if (selectedDeviceType) {
    fillBrandOptions(selectedDeviceType);
  } else {
    brandSelect.replaceChildren(new Option("Escolha a marca", ""));
  }
  fillModelOptions("");
  unknownDevice = false;
  updatePhotoPicker();
  statusMessage.textContent = "";
});

brandSelect.addEventListener("change", () => {
  otherBrandField.hidden = brandSelect.value !== "other";
  otherBrandInput.value = "";
  fillModelOptions(brandSelect.value);
  modelField.hidden = !brandSelect.value || brandSelect.value === "unknown";
  otherModelField.hidden = true;
  unknownDevice = brandSelect.value === "unknown" || devicePhotoInput.files.length > 0;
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

unknownDeviceButton.addEventListener("click", () => {
  unknownDevice = true;
  if (!brandSelect.value) {
    brandSelect.value = "unknown";
    fillModelOptions("unknown");
  }
  if (!modelSelect.value) {
    modelSelect.value = "unknown";
  }
  updatePhotoPicker();
  speak("Você pode escolher uma foto do aparelho. A foto ficará apenas neste navegador.");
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

document.querySelector("#confirm-device").addEventListener("click", () => {
  if (!selectedDeviceType) {
    statusMessage.textContent = needsDeviceCategory
      ? "Escolha a categoria do produto."
      : "Escolha o tipo do aparelho.";
    if (needsDeviceCategory) {
      deviceCategorySelect.focus();
    } else {
      deviceTypeButtons[0].focus();
    }
    return;
  }
  if (!brandSelect.value) {
    statusMessage.textContent = "Escolha a marca ou toque em “Não sei a marca ou o modelo”.";
    brandSelect.focus();
    return;
  }
  if (brandSelect.value === "other" && !otherBrandInput.value.trim() && !unknownDevice) {
    statusMessage.textContent = "Digite a marca do aparelho ou escolha “Não sei a marca ou o modelo”.";
    otherBrandInput.focus();
    return;
  }
  if (brandSelect.value !== "unknown" && !modelSelect.value && !unknownDevice) {
    statusMessage.textContent = "Escolha o modelo ou toque em “Não sei a marca ou o modelo”.";
    modelSelect.focus();
    return;
  }
  if (modelSelect.value === "other" && !modelInput.value.trim() && !unknownDevice) {
    statusMessage.textContent = "Digite o modelo ou escolha “Não sei a marca ou o modelo”.";
    modelInput.focus();
    return;
  }

  const deviceRecorded = recordDeviceChoice();
  deviceConfirmed = true;
  showConfigurationScreen(deviceRecorded
    ? ""
    : "Aparelho confirmado, mas não foi possível atualizar a ordem dos mais buscados.");
});

document.querySelector("#back-to-welcome").addEventListener("click", showWelcomeScreen);
document.querySelector("#back-to-explore").addEventListener("click", () => {
  deviceConfirmed = false;
  selectedTask = "";
  showExploreScreen();
});
document.querySelector("#back-to-model").addEventListener("click", returnToModelScreen);
document.querySelector("#back-to-configuration").addEventListener("click", returnToConfigurationScreen);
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
    microphoneHint.textContent = "Fala local indisponível. Digite o nome ou modelo do aparelho.";
    return;
  }

  try {
    const availability = await SpeechRecognitionConstructor.available({
      langs: ["pt-BR"],
      processLocally: true
    });

    if (availability !== "available") {
      microphoneButton.disabled = true;
      microphoneHint.textContent = "Fala local indisponível. Digite o nome ou modelo do aparelho.";
      return;
    }
  } catch (error) {
    microphoneButton.disabled = true;
    microphoneHint.textContent = "Não foi possível ativar a fala. Digite o nome ou modelo do aparelho.";
    return;
  }

  recognition = new SpeechRecognitionConstructor();
  recognition.lang = "pt-BR";
  recognition.processLocally = true;
  recognition.continuous = false;
  recognition.interimResults = false;
  microphoneButton.disabled = false;
  microphoneHint.textContent = "Fale seu pedido.";

  microphoneButton.setAttribute("aria-label", "Falar nome do aparelho");
  microphoneButton.addEventListener("click", () => {
    statusMessage.textContent = "Diga o nome ou modelo do aparelho que quer configurar.";
    try {
      recognition.start();
    } catch (error) {
      statusMessage.textContent = "Não foi possível iniciar o microfone. Você pode digitar o aparelho.";
    }
  });

  recognition.addEventListener("result", (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript;
    if (!transcript) {
      statusMessage.textContent = "Não consegui entender. Você pode falar novamente ou digitar o aparelho.";
      return;
    }

    requestInput.value = transcript;
    selectedTask = "";
    scheduleDeviceSuggestions(transcript);
    statusMessage.textContent = "Busca realizada. Escolha uma sugestão de aparelho para continuar.";
    speak(`Eu entendi: ${transcript}. Confira as sugestões de aparelho.`);
  });

  recognition.addEventListener("error", (event) => {
    const message = event.error === "not-allowed"
        ? "Microfone bloqueado. Digite o nome ou modelo do aparelho."
        : "Não reconheci. Tente novamente ou digite o aparelho.";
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
