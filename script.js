// Basic logic and UI wiring
document.addEventListener('DOMContentLoaded', () => {
  const els = {
    cloud: el('#cloud'), cloudOut: el('#cloudOut'),
    press: el('#press'), pressOut: el('#pressOut'),
    trans: el('#trans'), transOut: el('#transOut'),
    hum: el('#hum'), humOut: el('#humOut'),
    wind: el('#wind'), windOut: el('#windOut'),
    prec: el('#prec'), precOut: el('#precOut'),
    bortle: el('#bortle'), bortleOut: el('#bortleOut'),
    moon: el('#moon'), moonOut: el('#moonOut'),
    evaluateBtn: el('#evaluateBtn'),
    fetchWeather: el('#fetchWeather'),
    statusBadge: el('#statusBadge'),
    scoreText: el('#scoreText'),
    reasonList: el('#reasonList'),
    tips: el('#tips')
  };

  // link outputs
  [['cloud','cloudOut'],['press','pressOut'],['trans','transOut'],['hum','humOut'],
   ['wind','windOut'],['prec','precOut'],['bortle','bortleOut'],['moon','moonOut']]
    .forEach(([i,o]) => {
      el('#'+i).addEventListener('input', () => {
        el('#'+o).textContent = el('#'+i).value;
      });
      el('#'+o).textContent = el('#'+i).value;
    });

  // evaluation
  els.evaluateBtn.addEventListener('click', () => {
    const data = readInputs();
    const result = evaluateConditions(data);
    renderResult(result);
  });

  // helpers
  function el(s){ return document.querySelector(s) }
  function readInputs(){
    return {
      cloud: Number(els.cloud.value),
      press: Number(els.press.value),
      trans: Number(els.trans.value),
      hum: Number(els.hum.value),
      wind: Number(els.wind.value),
      prec: Number(els.prec.value),
      bortle: Number(els.bortle.value),
      moon: Number(els.moon.value)
    };
  }

  function evaluateConditions(d){
    const reasons = [];
    const tips = [];
    if (d.prec >= 50) {
      reasons.push(`Alto rischio precipitazioni (${d.prec}%) — NON uscire.`);
      return {score:0, verdict:'NON OTTIMALE', reasons, tips: ['Evita di portare strumenti all\'aperto sotto precipitazioni.']};
    }
    if (d.cloud >= 80) {
      reasons.push(`Copertura nuvolosa molto alta (${d.cloud}%) — cielo coperto.`);
      return {score:0, verdict:'NON OTTIMALE', reasons, tips: ['Riprogramma quando la copertura è più bassa.']};
    }

    // punteggio pressione
    let pressScore = 0.5;
    if (d.press >= 1000 && d.press <= 1025) pressScore = 1;
    else if (d.press < 995) pressScore = 0.2;
    else if (d.press > 1035) pressScore = 0.6;
    else pressScore = 0.7;

    const cloudScore = (100 - d.cloud) / 100;
    const transScore = (d.trans - 1) / 9;
    const bortleScore = (9 - (d.bortle - 1)) / 8;
    const moonPenalty = 1 - (d.moon * 0.5);
    const humPenalty = d.hum > 80 ? 0.7 : (d.hum > 60 ? 0.85 : 1);
    const windPenalty = d.wind > 30 ? 0.8 : 1;

    const w = { cloud: 0.35, press: 0.2, trans: 0.15, bortle: 0.15, moon: 0.15 };

    let raw = cloudScore*w.cloud + pressScore*w.press + transScore*w.trans + bortleScore*w.bortle + moonPenalty*w.moon;
    raw = raw * humPenalty * windPenalty;

    const score = Math.max(0, Math.min(1, raw));

    reasons.push(`Copertura: ${d.cloud}% → contributo ${(cloudScore*w.cloud).toFixed(2)}`);
    reasons.push(`Pressione: ${d.press} hPa → contributo ${(pressScore*w.press).toFixed(2)}`);
    reasons.push(`Trasparenza: ${d.trans}/10 → contributo ${(transScore*w.trans).toFixed(2)}`);
    reasons.push(`Bortle: ${d.bortle} → contributo ${(bortleScore*w.bortle).toFixed(2)}`);
    reasons.push(`Fase lunare: ${(d.moon*100).toFixed(0)}% → penalty ${(1-moonPenalty).toFixed(2)}`);

    if (d.hum > 80) reasons.push(`Umidità elevata (${d.hum}%) → possibile rugiada e scarsa trasparenza.`);
    if (d.wind > 30) reasons.push(`Vento forte (${d.wind} km/h) → vibrazioni al telescopio.`);

    if (score > 0.75) {
      tips.push('Condizioni ottime: porta il telescopio, usa oculari a medio/alto ingrandimento.');
    } else if (score > 0.5) {
      tips.push('Condizioni buone: prediligi oggetti a basso/medio ingrandimento (galassie, ammassi).');
    } else {
      tips.push('Condizioni mediocri: considera di rimandare o osservare oggetti luminosi (Luna, Giove, Saturno).');
    }

    return {
      score,
      verdict: score >= 0.75 ? 'OTTIMALE' : (score >= 0.5 ? 'DISCRETA' : 'NON OTTIMALE'),
      reasons,
      tips
    };
  }

  function renderResult(res){
    const status = el('#statusBadge');
    status.className = 'status';
    if(res.verdict === 'OTTIMALE'){ status.classList.add('good'); status.textContent = 'OTTIMALE'; }
    else if(res.verdict === 'DISCRETA'){ status.classList.add('ok'); status.textContent = 'DISCRETA'; }
    else { status.classList.add('bad'); status.textContent = 'NON OTTIMALE'; }

    el('#scoreText').textContent = `Punteggio: ${(res.score*100).toFixed(0)}/100 — ${res.verdict}`;

    const rl = el('#reasonList');
    rl.innerHTML = '';
    res.reasons.forEach(r => {
      const li = document.createElement('li');
      li.textContent = r;
      rl.appendChild(li);
    });

    const tips = el('#tips');
    tips.innerHTML = '';
    res.tips.forEach(t => {
      const p = document.createElement('div'); p.textContent = '• ' + t; tips.appendChild(p);
    });
  }
});
