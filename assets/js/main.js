const API_URL = "https://mindicador.cl/api";

// Referencias a los elementos del DOM
const clpAmountInput = document.getElementById("clp-amount");
const currencySelect = document.getElementById("currency-select");
const convertBtn = document.getElementById("convert-btn");
const resultText = document.getElementById("result-text");
const errorMessage = document.getElementById("error-message");
const chartContainer = document.getElementById("chart-container");
const chartSvg = document.getElementById("chart-svg");

/**
 * Realiza la conversión de monedas y muestra el resultado en el DOM.
 */
const convertCurrency = async () => {
	// Limpiar resultados y errores anteriores
	resultText.textContent = "";
	errorMessage.textContent = "";
	chartContainer.style.display = "none";

	const clpAmount = parseFloat(clpAmountInput.value);
	const currencyCode = currencySelect.value;

	// Validaciones iniciales
	if (isNaN(clpAmount) || clpAmount <= 0) {
		errorMessage.textContent = "Por favor, ingrese un monto válido.";
		return;
	}
	if (!currencyCode) {
		errorMessage.textContent = "Por favor, seleccione una moneda.";
		return;
	}

	try {
		// Realizamos la petición a la API
		const response = await fetch(`${API_URL}/${currencyCode}`);
		if (!response.ok) {
			throw new Error(`Error HTTP: ${response.status}`);
		}
		const data = await response.json();

		// Obtenemos el valor actual de la moneda
		const exchangeRate = data.serie[0].valor;

		// Calculamos y mostramos el resultado
		const convertedValue = clpAmount / exchangeRate;
		resultText.textContent = `Resultado: $${convertedValue.toFixed(2)}`;

		// Obtenemos los últimos 10 días para el gráfico
		const historicalData = data.serie.slice(0, 10).reverse();
		if (historicalData.length > 0) {
			drawChart(historicalData);
		}
	} catch (error) {
		console.error("Error al obtener los datos de la API:", error);
		errorMessage.textContent = `Error: No se pudo obtener el tipo de cambio. ${error.message}`;
	}
};

/**
 * Dibuja un gráfico de línea con D3.js para mostrar el historial de 10 días.
 * @param {Array<Object>} data - Array de objetos con el historial de valores.
 */
const drawChart = (data) => {
	chartContainer.style.display = "block";
	chartSvg.innerHTML = ""; // Limpiamos el SVG anterior

	const margin = { top: 10, right: 8, bottom: 64, left: 32 };
	const fullWidth = chartContainer.clientWidth;
	const fullHeight = chartContainer.clientHeight;
	const width = fullWidth - margin.left - margin.right;
	const height = fullHeight - margin.top - margin.bottom;

	const svg = d3
		.select("#chart-svg")
		.attr("viewBox", `0 0 ${fullWidth} ${fullHeight}`)
		.attr("preserveAspectRatio", "xMidYMid meet")
		.append("g")
		// Movemos el grupo de dibujo para respetar los márgenes
		.attr("transform", `translate(${margin.left},${margin.top})`);

	const parseDate = d3.timeParse("%Y-%m-%d");
	data.forEach((d) => {
		d.fecha = parseDate(d.fecha.split("T")[0]);
		d.valor = +d.valor;
	});

	// Definimos las escalas
	const x = d3
		.scaleTime()
		.domain(d3.extent(data, (d) => d.fecha))
		.range([0, width]);

	const y = d3
		.scaleLinear()
		.domain([d3.min(data, (d) => d.valor) - 10, d3.max(data, (d) => d.valor) + 10])
		.range([height, 0]);

	// Creamos el generador de la línea
	const line = d3
		.line()
		.curve(d3.curveCardinal.tension(0.3))
		.x((d) => x(d.fecha))
		.y((d) => y(d.valor));

	// Dibujamos la línea
	svg.append("path").datum(data).attr("class", "line-chart").attr("d", line);

	// Dibujamos los ejes
	svg
		.append("g")
		.attr("transform", `translate(0,${height})`)
		.attr("class", "axis")
		.call(d3.axisBottom(x).tickFormat(d3.timeFormat("%Y-%m-%d")));

	svg.append("g").attr("class", "axis").call(d3.axisLeft(y));
};

// Asignamos el evento al botón
convertBtn.addEventListener("click", convertCurrency);
