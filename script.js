document.addEventListener("DOMContentLoaded", () => {
  caricaMappaSVG();
  caricaLocaliJSON();
});

async function caricaMappaSVG() {
  const risposta = await fetch("mappa.svg");
  document.getElementById("mappa-container").innerHTML = await risposta.text();
}

async function caricaLocaliJSON() {
  const risposta = await fetch("locali.json");
  const locali = await risposta.json();

  const selectDa = document.getElementById("select-da");
  const selectA = document.getElementById("select-a");

  locali.forEach(l => {
    selectDa.innerHTML += `<option value="${l.id}">${l.nome}</option>`;
    selectA.innerHTML += `<option value="${l.id}">${l.nome}</option>`;
  });
}

async function aggiornaEvidenziazione() {
  rimuoviSelezioniPrecedenti();

  const idPartenza = document.getElementById("select-da").value;
  const idDestinazione = document.getElementById("select-a").value;
  const infoBox = document.getElementById("info-percorso");

  if (idPartenza) document.getElementById(idPartenza)?.classList.add("selezionato-da");
  if (idDestinazione) document.getElementById(idDestinazione)?.classList.add("selezionato-a");

  if (idPartenza && idDestinazione) {
    if (idPartenza === idDestinazione) {
      infoBox.textContent = "Partenza e destinazione coincidono.";
      return;
    }

    try {
      const risposta = await fetch("grafo.json");
      const grafo = await risposta.json();

      const percorsoNodi = calcolaDijkstra(grafo, idPartenza, idDestinazione);

      if (percorsoNodi.length > 0) {
        disegnaPercorsoAnimato(percorsoNodi);
        const distanzaTotale = calcolaDistanzaTotale(grafo, percorsoNodi);
        infoBox.innerHTML = `Percorso trovato! Distanza stimata: <strong>${distanzaTotale} m</strong>`;
      } else {
        infoBox.textContent = "Nessun percorso trovato tra i due edifici.";
      }
    } catch (errore) {
      console.error("Errore nel calcolo del percorso:", errore);
      infoBox.textContent = "Errore durante il caricamento dei dati del percorso.";
    }
  } else {
    infoBox.textContent = "Seleziona partenza e destinazione dal menu o cliccando sugli edifici nella mappa.";
  }
}

function calcolaDistanzaTotale(grafo, nodi) {
  let totale = 0;
  for (let i = 0; i < nodi.length - 1; i++) {
    totale += grafo[nodi[i]][nodi[i + 1]] || 0;
  }
  return totale;
}

function ottieniCoordinateNodo(idNodo) {
  const elemento = document.getElementById(idNodo);
  if (!elemento) return null;

  if (elemento.tagName.toLowerCase() === "circle") {
    return `${elemento.getAttribute("cx")},${elemento.getAttribute("cy")}`;
  }

  const rect = elemento.querySelector("rect") || elemento;
  const x = parseFloat(rect.getAttribute("x")) + parseFloat(rect.getAttribute("width")) / 2;
  const y = parseFloat(rect.getAttribute("y")) + parseFloat(rect.getAttribute("height")) / 2;

  return `${x},${y}`;
}

function disegnaPercorsoAnimato(nodi) {
  const svgRoot = document.querySelector("#mappa-container svg");
  if (!svgRoot) return;

  const puntiStringa = nodi
    .map(id => ottieniCoordinateNodo(id))
    .filter(Boolean)
    .join(" ");

  if (puntiStringa) {
    const gDinamico = document.createElementNS("http://w3.org", "g");
    gDinamico.id = "layer-percorso-dinamico";

    const polyline = document.createElementNS("http://w3.org", "polyline");
    polyline.setAttribute("points", puntiStringa);
    polyline.setAttribute("class", "percorso-animato");

    gDinamico.appendChild(polyline);

    const layerEdifici = svgRoot.querySelector("#layer-edifici");
    if (layerEdifici) {
      svgRoot.insertBefore(gDinamico, layerEdifici);
    } else {
      svgRoot.appendChild(gDinamico);
    }
  }
}

function rimuoviSelezioniPrecedenti() {
  document.querySelectorAll(".selezionato-a, .selezionato-da").forEach(el => {
    el.classList.remove("selezionato-a", "selezionato-da");
  });
  document.querySelector("#layer-percorso-dinamico")?.remove();
}

function selezionaDaMappa(idEdificio) {
  const selectDa = document.getElementById("select-da");
  const selectA = document.getElementById("select-a");

  if (!selectDa.value) {
    selectDa.value = idEdificio;
  } else if (!selectA.value && selectDa.value !== idEdificio) {
    selectA.value = idEdificio;
  } else {
    selectDa.value = idEdificio;
    selectA.value = "";
  }

  aggiornaEvidenziazione();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js', { scope: './' });
    } catch (errore) {
      console.error('Registrazione Service Worker fallita:', errore);
    }
  });
}