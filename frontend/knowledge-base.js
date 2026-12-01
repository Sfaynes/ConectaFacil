"use strict";

window.conectafacilKnowledgeBase = Object.freeze({
  recommendedTaskIds: ["wifi", "text-size", "brightness", "bluetooth"],
  tasks: {
    "install-app": {
      title: "Baixar um aplicativo",
      description: "Encontrar e instalar um aplicativo pela App Store",
      icon: "App",
      sources: {
        Apple: {
          label: "Apple: baixar apps no iPhone",
          url: "https://support.apple.com/pt-br/102590"
        }
      }
    },
    wifi: {
      title: "Conectar ao Wi-Fi",
      description: "Conectar ou trocar a rede de internet",
      icon: "Wi-Fi",
      sources: {
        android: {
          label: "Google Android: conectar-se a uma rede Wi-Fi",
          url: "https://support.google.com/android/answer/9075847?hl=pt-BR"
        }
      }
    },
    "text-size": {
      title: "Aumentar o tamanho das letras",
      description: "Deixar a leitura mais confortável",
      icon: "Aa",
      sources: {
        android: {
          label: "Google Android: tamanho do texto e exibição",
          url: "https://support.google.com/accessibility/android/answer/11183305?hl=pt-BR"
        },
        Samsung: {
          label: "Samsung: tamanho e estilo da fonte no Galaxy",
          url: "https://www.samsung.com/br/support/mobile-devices/como-ajustar-o-tamanho-e-o-estilo-da-fonte-em-seu-samsung-galaxy/"
        }
      }
    },
    brightness: {
      title: "Ajustar o brilho da tela",
      description: "Deixar a tela mais clara ou mais escura",
      icon: "Br",
      sources: {
        android: {
          label: "Google Android: brilho e bateria",
          url: "https://support.google.com/android/answer/7664692?hl=pt-BR"
        }
      }
    },
    bluetooth: {
      title: "Conectar um acessório Bluetooth",
      description: "Usar fone, caixa de som ou outro acessório",
      icon: "BT",
      sources: {
        android: {
          label: "Google Android: encontrar e configurar Bluetooth",
          url: "https://support.google.com/android/answer/9417604?hl=pt-BR"
        }
      }
    }
  }
});
