const $ = id => document.getElementById(id);
const champs = ["nom", "tel", "date", "heure", "note"];

let liste = [];
try { liste = JSON.parse(localStorage.getItem("rdv")) || []; } catch (e) {}
const sauver = () => localStorage.setItem("rdv", JSON.stringify(liste));

// Page Réserver
if ($("formulaire")) {
  const cases = [...document.querySelectorAll("input[type=checkbox]")];
  const coches = () => cases.filter(c => c.checked);
  const total = () => {
    const somme = coches().reduce((t, c) => t + Number(c.dataset.prix), 0);
    $("total").textContent = "Total estimé : " + somme + " FCFA";
  };
  cases.forEach(c => c.onchange = total);

  // Si on vient du bouton "Modifier", on remplit le formulaire
  const id = Number(localStorage.getItem("modifier"));
  localStorage.removeItem("modifier");
  const ancien = liste.find(r => r.id === id);
  let enEdition = null;
  if (ancien) {
    enEdition = ancien.id;
    champs.forEach(k => $(k).value = ancien[k]);
    cases.forEach(c => c.checked = ancien.services.includes(c.value));
    total();
  }

  $("formulaire").onsubmit = e => {
    e.preventDefault();
    const r = { id: enEdition || Date.now(), services: coches().map(c => c.value) };
    champs.forEach(k => r[k] = $(k).value.trim());
    const dire = t => $("msg").textContent = t;

    if (!r.nom || !r.tel || !r.date || !r.heure || r.services.length === 0)
      return dire("❌ Remplissez tous les champs obligatoires.");
    if (!/^\+?[\d ]{8,18}$/.test(r.tel)) return dire("❌ Numéro de téléphone invalide.");
    if (new Date(r.date + "T" + r.heure) < new Date()) return dire("❌ Choisissez une date à venir.");
    if (new Date(r.date).getDay() === 0) return dire("❌ Le salon est fermé le dimanche.");
    if (r.heure < "08:00" || r.heure > "19:00") return dire("❌ Le salon est ouvert de 8 h à 19 h.");

    if (enEdition) liste = liste.map(x => x.id === enEdition ? r : x);
    else liste.push(r);
    sauver();
    enEdition = null;
    $("formulaire").reset();
    total();
    dire("✅ Rendez-vous enregistré.");
  };
}

// Page Rendez-vous
if ($("lignes")) {
  const afficher = () => {
    const q = $("recherche").value.toLowerCase();
    $("lignes").innerHTML = "";
    liste.filter(r => (r.nom + " " + r.tel).toLowerCase().includes(q)).forEach(r => {
      const tr = document.createElement("tr");
      [r.nom, r.services.join(", "), r.date, r.heure].forEach(v => tr.insertCell().textContent = v);
      const actions = tr.insertCell();
      const bouton = (texte, action) => {
        const b = document.createElement("button");
        b.textContent = texte;
        b.onclick = action;
        actions.appendChild(b);
      };
      bouton("Voir", () => $("detail").textContent =
        r.nom + " (" + r.tel + ") : " + (r.note || "aucun commentaire"));
      bouton("Modifier", () => {
        localStorage.setItem("modifier", r.id);
        location.href = "reserve.html";
      });
      bouton("Supprimer", () => {
        if (!confirm("Supprimer le rendez-vous de " + r.nom + " ?")) return;
        liste = liste.filter(x => x.id !== r.id);
        sauver();
        $("detail").textContent = "";
        afficher();
      });
      $("lignes").appendChild(tr);
    });
  };
  $("recherche").oninput = afficher;
  afficher();
}

// Page Contact (démonstration, rien n'est envoyé)
if ($("contact")) {
  $("contact").onsubmit = e => {
    e.preventDefault();
    if (!$("cnom").value.trim() || !$("cmsg").value.trim())
      return $("retour").textContent = "❌ Remplissez les deux champs.";
    $("contact").reset();
    $("retour").textContent = "✅ Message noté (démonstration).";
  };
}