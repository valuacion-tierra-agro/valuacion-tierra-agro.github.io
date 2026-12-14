// Bloque «Metodología» de «Datos y fuentes»: cinco desplegables con los resultados estadísticos de la tesis.
// Todas las cifras salen de datos/datos-metodologia.js (window.TESIS_METODOLOGIA); acá no se calcula ningún estadístico.
(function (raiz) {
  "use strict";

  var CULTIVOS = ["Trigo", "Soja", "Maíz"];

  function coma(n, dec) { return n.toFixed(dec).replace(".", ",").replace("-", "−"); }

  function montar(contenedor) {
    var D = raiz.TESIS_METODOLOGIA;
    var app = raiz.TESIS_APP;
    if (!D || !app) return;
    var el = app.el;
    var EC = raiz.TESIS_EC;
    var graficos = EC ? EC.crear(function () { redibujarAbiertos(); }) : null;
    var pintores = {}; // clave -> función que dibuja el gráfico del desplegable

    function redibujarAbiertos() {
      Object.keys(pintores).forEach(function (k) {
        var d = raiz.document.getElementById("df-acordeon-met-" + k);
        if (d && d.open) pintores[k]();
      });
    }

    function nodoGrafico(id, etiqueta, alto) {
      return el("div", { id: id, "class": "met-grafico", role: "img", "aria-label": etiqueta, style: "height:" + (alto || 340) + "px" });
    }

    function acordeon(clave, nombre, cuerpoNodos, pintar) {
      var cuerpo = el("div", { "class": "df-acordeon-cuerpo" }, cuerpoNodos);
      var d = el("details", { "class": "df-acordeon", id: "df-acordeon-met-" + clave }, [el("summary", null, nombre), cuerpo]);
      pintores[clave] = pintar;
      d.addEventListener("toggle", function () { if (d.open) pintar(); });
      return d;
    }

    function tabla(titulo, cabeceras, filas) {
      return el("div", { "class": "tabla-contenedor" }, el("table", { "class": "mc-tabla met-tabla" }, [
        el("caption", null, titulo),
        el("thead", null, el("tr", null, cabeceras.map(function (c) { return el("th", { scope: "col" }, c); }))),
        el("tbody", null, filas)
      ]));
    }

    function base(t, extra) {
      var o = {
        animation: t.animar, textStyle: EC.estiloTexto(t),
        tooltip: EC.tooltipDelTema(t, extra.tooltip),
        grid: { left: 56, right: 16, top: 56, bottom: 40, containLabel: false },
        legend: { top: 0, textStyle: { color: t.texto, fontFamily: t.fuente }, inactiveColor: t.bordeFuerte }
      };
      Object.keys(extra).forEach(function (k) { if (k !== "tooltip") o[k] = extra[k]; });
      return o;
    }
    function ejeY(t, nombre, extra) {
      var o = { type: "value", name: nombre, nameTextStyle: { color: t.suave, align: "left" }, axisLabel: { color: t.suave, formatter: function (v) { return String(v).replace(".", ",").replace("-", "−"); } }, splitLine: { lineStyle: { color: t.borde } } };
      Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; });
      return o;
    }
    function ejeCat(t, datos) {
      return { type: "category", data: datos, axisLabel: { color: t.texto, interval: 0, fontSize: 11 }, axisLine: { onZero: true, lineStyle: { color: t.bordeFuerte } }, axisTick: { show: false } };
    }
    function lineaCero(t) {
      return { silent: true, symbol: "none", label: { show: false }, lineStyle: { color: t.texto, width: 1.5, type: "solid" }, data: [{ yAxis: 0 }] };
    }

    // ---------- 1. Wilcoxon unilateral ----------
    var W = D.wilcoxonRk;
    var estW = { riesgo: "con", cobertura: "sin" };
    var campanasW = [];
    W.pares.forEach(function (p) { if (campanasW.indexOf(p.campana) < 0) campanasW.push(p.campana); });
    var todos = [];
    W.pares.forEach(function (p) { todos.push(p.conCobertura, p.sinCobertura); });
    var yMin = Math.floor(Math.min.apply(null, todos) / 5) * 5, yMax = Math.ceil(Math.max.apply(null, todos) / 5) * 5;
    var lineaCon = el("p", { "class": "met-titulo-linea" }, W.titulo.con);
    var lineaSin = el("p", { "class": "met-titulo-linea" }, W.titulo.sin);
    var graficoW = nodoGrafico("met-g-wilcoxon", "Gráfico de barras: diferencia entre rentabilidad y costo de oportunidad (R menos k), en puntos porcentuales, por año de cosecha y cultivo", 360);
    function marcarW() {
      lineaCon.setAttribute("class", "met-titulo-linea" + (estW.riesgo === "con" ? " met-activa" : ""));
      lineaSin.setAttribute("class", "met-titulo-linea" + (estW.riesgo === "sin" ? " met-activa" : ""));
    }
    function pintarW() {
      marcarW();
      if (!graficos) return;
      var t = EC.tema();
      var campoV = estW.cobertura === "con" ? "conCobertura" : "sinCobertura";
      var series = CULTIVOS.map(function (c) {
        return {
          name: c, type: "bar", barGap: "8%", itemStyle: { color: t.cultivos[c] },
          data: campanasW.map(function (cam) {
            var p = W.pares.filter(function (x) { return x.riesgoPais === estW.riesgo && x.cultivo === c && x.campana === cam; })[0];
            return p ? p[campoV] : null;
          }),
          markLine: c === "Trigo" ? lineaCero(t) : undefined
        };
      });
      graficos.dibujar("wilcoxon", graficoW, base(t, {
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: function (v) { return coma(v, 1) + " p.p."; } },
        xAxis: ejeCat(t, campanasW.map(function (c) { return c; })),
        yAxis: ejeY(t, "p.p.", { min: yMin, max: yMax, interval: 5 }),
        series: series
      }));
    }
    function grupoBotones(etiqueta, opciones, campo) {
      var botones = opciones.map(function (op) {
        var b = el("button", { type: "button", "class": "sc-chip", "aria-pressed": estW[campo] === op[0] ? "true" : "false" }, op[1]);
        b.addEventListener("click", function () {
          estW[campo] = op[0];
          botones.forEach(function (x, i) { x.setAttribute("aria-pressed", opciones[i][0] === op[0] ? "true" : "false"); });
          pintarW();
        });
        return b;
      });
      return el("div", { "class": "sc-chips met-selector", role: "group", "aria-label": etiqueta }, botones);
    }
    var dW = acordeon("wilcoxon", "Rentabilidad frente al costo de oportunidad (Wilcoxon unilateral)", [
      el("div", { "class": "met-titulos" }, [lineaCon, lineaSin]),
      grupoBotones("Riesgo país", [["con", "Con riesgo país"], ["sin", "Sin riesgo país"]], "riesgo"),
      grupoBotones("Cobertura", [["sin", "Sin cobertura"], ["con", "Con cobertura"]], "cobertura"),
      graficoW,
      el("p", { "class": "ayuda met-nota" }, W.nota)
    ], pintarW);
    marcarW();

    // ---------- 2. Pitman-Morgan ----------
    var S = D.sorpresa;
    var graficoS = nodoGrafico("met-g-sorpresa", "Gráfico de puntos: desvío entre rentabilidad realizada y proyectada en 114 casos, por cultivo, sin y con cobertura, en puntos porcentuales", 380);
    function pintarS() {
      if (!graficos) return;
      var t = EC.tema();
      var etiquetas = [];
      var angosto = graficoS.clientWidth < 560;
      CULTIVOS.forEach(function (c) { etiquetas.push(c + (angosto ? " · " : "\n") + "Sin cobertura", c + (angosto ? " · " : "\n") + "Con cobertura"); });
      var series = [];
      CULTIVOS.forEach(function (c, ci) {
        var casos = S.casos.filter(function (x) { return x.cultivo === c; });
        [["sin", 0, "Sin cobertura"], ["con", 1, "Con cobertura"]].forEach(function (m) {
          var pos = ci * 2 + m[1];
          series.push({
            name: c + " · " + m[2], type: "scatter", symbolSize: 7,
            itemStyle: m[0] === "sin" ? { color: t.cultivos[c], opacity: 0.85 } : { color: "transparent", borderColor: t.cultivos[c], borderWidth: 1.6 },
            data: casos.map(function (x, i) { return [pos + ((i * 37) % 101 / 100 - 0.5) * 0.6, x[m[0]]]; }),
            markLine: ci === 0 && m[1] === 0 ? lineaCero(t) : undefined
          });
        });
      });
      graficos.dibujar("sorpresa", graficoS, base(t, {
        legend: { show: false },
        tooltip: { trigger: "item", formatter: function (p) { return p.seriesName + "<br/>" + coma(p.value[1], 1) + " p.p."; } },
        grid: { left: 56, right: 16, top: 32, bottom: angosto ? 110 : 56 },
        xAxis: { type: "value", min: -1, max: 6, interval: 1, axisLine: { show: false, onZero: false }, axisTick: { show: false }, splitLine: { show: false },
          axisLabel: { color: t.texto, fontSize: 11, lineHeight: 14, interval: 0, rotate: angosto ? 50 : 0, formatter: function (v) { return Math.round(v) >= 0 && Math.round(v) <= 5 && Math.abs(v - Math.round(v)) < 1e-6 ? etiquetas[Math.round(v)] : ""; } } },
        yAxis: ejeY(t, "p.p.", { axisLine: { onZero: false, show: false } }),
        series: series
      }));
    }
    var filasS = S.tabla4.map(function (f) {
      var total = f.cultivo === "Total";
      return el("tr", { "class": total ? "met-total" : "" }, [
        el("th", { scope: "row" }, f.cultivo), el("td", null, f.desvioSin), el("td", null, f.desvioCon), el("td", null, f.reduccion),
        el("td", null, f.efectividad), el("td", null, f.pm), el("td", null, f.red50)
      ]);
    });
    var dS = acordeon("sorpresa", "Reducción del riesgo con cobertura (Pitman-Morgan)", [
      el("p", { "class": "met-titulo-linea met-activa" }, S.titulo),
      graficoS,
      tabla("Tabla 4", ["Cultivo", "Desvío sin cobertura", "Desvío con cobertura", "Reducción", "Efectividad (E)", "Pitman-Morgan (p)", "Reducción con 50% cubierto"], filasS),
      el("p", { "class": "ayuda met-nota" }, S.nota)
    ], pintarS);

    // ---------- 3. Wilcoxon bilateral ----------
    var C = D.coberturaVsSpot;
    var graficoC = nodoGrafico("met-g-cobertura", "Gráfico de barras: diferencia de margen bruto entre con y sin cobertura, en USD por hectárea, por campaña y cultivo", 360);
    function pintarC() {
      if (!graficos) return;
      var t = EC.tema();
      var campanas = [];
      C.c2.forEach(function (f) { if (campanas.indexOf(f[1]) < 0) campanas.push(f[1]); });
      var series = CULTIVOS.map(function (c) {
        return {
          name: c, type: "bar", barGap: "8%", itemStyle: { color: t.cultivos[c] },
          data: campanas.map(function (cam) { var f = C.c2.filter(function (x) { return x[0] === c && x[1] === cam; })[0]; return f ? f[4] : null; }),
          markLine: c === "Trigo" ? lineaCero(t) : undefined
        };
      });
      graficos.dibujar("cobertura", graficoC, base(t, {
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: function (v) { return v + " USD/ha"; } },
        grid: { left: 64, right: 16, top: 56, bottom: 40 },
        xAxis: ejeCat(t, campanas),
        yAxis: ejeY(t, "USD/ha"),
        series: series
      }));
    }
    var dC = acordeon("cobertura", "Rentabilidad con y sin cobertura (Wilcoxon bilateral)", [
      el("p", { "class": "met-titulo-linea met-activa" }, C.titulo),
      graficoC,
      el("p", { "class": "ayuda met-nota" }, C.nota)
    ], pintarC);

    // ---------- 4. Proporción cubierta ----------
    var P = D.proporcion;
    var graficoP = nodoGrafico("met-g-proporcion", "Gráfico de líneas: reducción del desvío en porcentaje según la proporción cubierta, de 0 a 100 por ciento, con umbral de 50 por ciento", 340);
    function pintarP() {
      if (!graficos) return;
      var t = EC.tema();
      var marcas = P.tabla5.map(function (f) {
        var h = parseInt(f.h, 10);
        var r = P.curva.filter(function (c) { return c.h === h; })[0];
        return { coord: [h, r.reduccion], value: f.reduccion, label: { show: true, formatter: f.reduccion, position: "top", color: t.texto, fontFamily: t.fuente } };
      });
      graficos.dibujar("proporcion", graficoP, base(t, {
        legend: { show: false },
        tooltip: { trigger: "axis", valueFormatter: function (v) { return coma(v, 1) + "%"; } },
        grid: { left: 56, right: 24, top: 32, bottom: 48 },
        xAxis: { type: "value", min: 0, max: 100, interval: 25, name: "% cubierto", nameLocation: "middle", nameGap: 30, nameTextStyle: { color: t.suave },
          axisLabel: { color: t.texto, formatter: "{value}%" }, axisLine: { lineStyle: { color: t.bordeFuerte } }, splitLine: { show: false } },
        yAxis: ejeY(t, "Reducción %", { min: 0, max: 100, interval: 25, axisLabel: { color: t.suave, formatter: "{value}%" } }),
        series: [{
          name: "Reducción del desvío", type: "line", symbol: "none", lineStyle: { color: t.cultivos.Soja, width: 3 }, itemStyle: { color: t.cultivos.Soja },
          data: P.curva.map(function (c) { return [c.h, c.reduccion]; }),
          markLine: { silent: true, symbol: "none", lineStyle: { color: t.suave, type: "dashed", width: 1.5 }, label: { formatter: "umbral 50 %", position: "insideStartTop", color: t.suave, fontFamily: t.fuente }, data: [{ yAxis: 50 }] },
          markPoint: { symbol: "circle", symbolSize: 11, itemStyle: { color: t.texto, borderColor: t.cultivos.Soja, borderWidth: 2 }, data: marcas, tooltip: { show: false } }
        }]
      }));
    }
    var filasP = P.tabla5.map(function (f) {
      return el("tr", null, [el("th", { scope: "row" }, f.h), el("td", null, f.desvio), el("td", null, f.reduccion), el("td", null, f.efectividad),
        el("td", null, f.pm), el("td", null, f.supera), el("td", null, f.rk)]);
    });
    var dP = acordeon("proporcion", "Reducción del riesgo según la proporción cubierta", [
      el("p", { "class": "met-titulo-linea met-activa" }, P.titulo),
      graficoP,
      tabla("Tabla 5", ["Proporción cubierta", "Desvío con cobertura", "Reducción", "Efectividad (E)", "Pitman-Morgan (p)", "¿Reduce ≥ 50 %?", "R − k (k base)"], filasP),
      el("p", { "class": "ayuda met-nota" }, P.nota)
    ], pintarP);

    // ---------- 5. Beta ----------
    var B = D.beta;
    var graficoB = nodoGrafico("met-g-beta", "Gráfico de barras pareadas: beta apalancado y beta desapalancado por empresa comparable, con la mediana 0,217", 340);
    function pintarB() {
      if (!graficos) return;
      var t = EC.tema();
      graficos.dibujar("beta", graficoB, base(t, {
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: function (v) { return coma(v, 3); } },
        grid: { left: 48, right: 16, top: 56, bottom: 44 },
        xAxis: ejeCat(t, B.d1.map(function (f) { return f.empresa; })),
        yAxis: ejeY(t, "β", { min: 0 }),
        series: [
          { name: "βL (apalancado)", type: "bar", itemStyle: { color: t.bordeFuerte }, data: B.d1.map(function (f) { return f.blN; }) },
          { name: "βu (desapalancado)", type: "bar", itemStyle: { color: t.cultivos.Soja }, data: B.d1.map(function (f) { return f.buN; }),
            markLine: { silent: true, symbol: "none", lineStyle: { color: t.cultivos.Trigo, type: "dashed", width: 1.5 }, label: { formatter: "mediana 0,217", position: "insideStartTop", color: t.cultivos.Trigo, fontFamily: t.fuente }, data: [{ yAxis: 0.217 }] } }
        ]
      }));
    }
    var filasB = B.d1.map(function (f) {
      return el("tr", { "class": f.sig === "No" ? "met-atenuada" : "" }, [el("th", { scope: "row" }, f.empresa), el("td", null, f.ticker), el("td", null, f.bl), el("td", null, f.r2),
        el("td", null, f.p), el("td", null, f.t), el("td", null, f.de), el("td", null, f.bu), el("td", null, f.sig)]);
    });
    filasB.push(el("tr", { "class": "met-mediana" }, [el("th", { scope: "row" }, "Mediana (β del productor)"), el("td", null, ""), el("td", null, ""), el("td", null, ""),
      el("td", null, ""), el("td", null, ""), el("td", null, ""), el("td", null, "0,217"), el("td", null, "")]));
    var dB = acordeon("beta", "Beta del productor: comparables y desapalancamiento", [
      el("p", { "class": "met-titulo-linea met-activa" }, B.titulo),
      tabla("Tabla D1", ["Empresa", "Ticker", "βL (5 años)", "R²", "p-valor", "Tasa imp. (t)", "D/E prom.", "βu", "¿βL significativa?"], filasB),
      graficoB,
      el("p", { "class": "met-linea" }, B.formula),
      el("p", { "class": "met-linea" }, B.ejemplo),
      el("p", { "class": "ayuda met-nota" }, B.nota)
    ], pintarB);

    // Un solo desplegable «Metodología» (cerrado) que adentro tiene los cinco, también cerrados.
    contenedor.appendChild(el("details", { "class": "df-acordeon met-grupo", id: "df-acordeon-metodologia" }, [
      el("summary", null, "Metodología"),
      el("div", { "class": "df-acordeon-cuerpo met-grupo-cuerpo" }, [dW, dS, dC, dP, dB, el("p", { "class": "ayuda met-nota" }, D.fuente)])
    ]));
  }

  raiz.TESIS_METODOLOGIA_UI = { montar: montar };
})(typeof window !== "undefined" ? window : globalThis);
