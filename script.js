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

  $("formulaire").onsubmit = async e => {
    e.preventDefault();
    const r = {
      nom: $("nom").value.trim(),
      telephone: $("tel").value.trim(),
      service: coches().map(c => c.value).join(", "),
      date_rdv: $("date").value,
      heure: $("heure").value,
      note: $("note").value.trim()
    };
    const dire = t => $("msg").textContent = t;

    if (!r.nom || !r.telephone || !r.date_rdv || !r.heure || !r.service)
      return dire("❌ Remplissez tous les champs obligatoires.");
    if (!/^\+?[\d ]{8,18}$/.test(r.telephone)) return dire("❌ Numéro de téléphone invalide.");
    if (new Date(r.date_rdv + "T" + r.heure) < new Date()) return dire("❌ Choisissez une date à venir.");
    if (new Date(r.date_rdv).getDay() === 0) return dire("❌ Le salon est fermé le dimanche.");
    if (r.heure < "08:00" || r.heure > "19:00") return dire("❌ Le salon est ouvert de 8 h à 19 h.");

    const bouton = $("formulaire").querySelector("button");
    bouton.disabled = true;
    dire("Envoi…");
    const { error } = await db.from("rendez_vous").insert(r);
    bouton.disabled = false;
    if (error) { console.error(error); return dire("❌ Échec de l'envoi. Réessayez."); }
    $("formulaire").reset();
    total();
    dire("✅ Demande envoyée.");
  };
}

// Page Rendez-vous (réservée à l'administrateur)
if ($("lignes")) {
  let liste = [];

  const afficher = () => {
    const q = $("recherche").value.toLowerCase();
    $("lignes").innerHTML = "";
    liste.filter(r => (r.nom + " " + r.telephone).toLowerCase().includes(q)).forEach(r => {
      const tr = document.createElement("tr");
      [r.nom, r.service, r.date_rdv, r.heure.slice(0, 5), r.statut]
        .forEach(v => tr.insertCell().textContent = v);
      const actions = tr.insertCell();
      const bouton = (texte, action) => {
        const b = document.createElement("button");
        b.textContent = texte;
        b.onclick = action;
        actions.appendChild(b);
      };
      const changer = async requete => {
        const { error } = await requete;
        if (error) $("detail").textContent = error.message; else charger();
      };
      bouton("Voir", () => $("detail").textContent =
        r.nom + " (" + r.telephone + ") : " + (r.note || "aucun commentaire"));
      bouton("Confirmer", () => changer(db.from("rendez_vous").update({ statut: "confirmé" }).eq("id", r.id)));
      bouton("Annuler", () => changer(db.from("rendez_vous").update({ statut: "annulé" }).eq("id", r.id)));
      bouton("Supprimer", () => {
        if (confirm("Supprimer le rendez-vous de " + r.nom + " ?"))
          changer(db.from("rendez_vous").delete().eq("id", r.id));
      });
      $("lignes").appendChild(tr);
    });
  };

  const charger = async () => {
    const { data: { session } } = await db.auth.getSession();
    $("connexion").style.display = session ? "none" : "";
    $("panneau").style.display = session ? "" : "none";
    if (!session) return;
    const { data, error } = await db.from("rendez_vous").select().order("date_rdv").order("heure");
    if (error) return $("detail").textContent = error.message;
    liste = data;
    $("detail").textContent = data.length ? "" : "Aucun rendez-vous.";
    afficher();
  };

  $("connexion").onsubmit = async e => {
    e.preventDefault();
    const { error } = await db.auth.signInWithPassword({ email: $("email").value, password: $("mdp").value });
    if (error) $("detail").textContent = "❌ Connexion refusée."; else charger();
  };
  $("actualiser").onclick = charger;
  $("sortir").onclick = async () => {
    await db.auth.signOut();
    liste = [];
    $("lignes").innerHTML = "";
    $("detail").textContent = "";
    charger();
  };
  $("recherche").oninput = afficher;
  charger();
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

