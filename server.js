require('dotenv').config();
const express = require('express');
const axios = require('axios');
const app = express();

const PORT = process.env.PORT || 3000;
const FINNHUB_KEY = process.env.FINNHUB_API_KEY;

// Middleware
app.use(express.json());

// Endpoint: Precio actual de un símbolo
app.get('/price/:symbol', async (req, res) => {
    const symbol = req.params.symbol.toUpperCase();
    try {
        const response = await axios.get(`https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${FINNHUB_KEY}`);
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Endpoint: Datos históricos simulados últimos 20 días
app.get('/historical/:symbol', async (req, res) => {
    const symbol = req.params.symbol.toUpperCase();
    try {
        // Obtenemos solo el precio actual de Finnhub
        const response = await axios.get(
            `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${process.env.FINNHUB_API_KEY}`
        );
        const today = new Date();
        const prices = [];
        // Simulamos últimos 20 días generando precios cercanos al actual
        for (let i = 19; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            // Para no depender de históricos pagos, hacemos pequeña variación aleatoria
            const variation = (Math.random() - 0.5) * 2; // ±1
            prices.push({
                date: date.toISOString().split('T')[0],
                open: response.data.o + variation,
                high: response.data.h + variation,
                low: response.data.l + variation,
                close: response.data.c + variation,
            });
        }
        res.json({
            symbol,
            prices
        });
    } catch (error) {
        res.status(500).json({ error: error.response?.data || error.message });
    }
});

// Endpoint: Información de un solo símbolo
app.get('/symbols/:symbol', async (req, res) => {
    const symbol = req.params.symbol.toUpperCase();
    try {
        const response = await axios.get(`https://finnhub.io/api/v1/stock/symbol?exchange=US&token=${FINNHUB_KEY}`);
        const data = response.data.find(s => s.symbol === symbol);
        if (data) {
            res.json(data);
        } else {
            res.status(404).json({ error: 'Símbolo no encontrado' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Endpoint: Información de la empresa
app.get('/company/:symbol', async (req, res) => {
    const symbol = req.params.symbol.toUpperCase();
    try {
        const response = await axios.get(`https://finnhub.io/api/v1/stock/profile2?symbol=${symbol}&token=${FINNHUB_KEY}`);
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Endpoint: Conversión USD -> HNL usando CurrencyFreaks
app.get('/convert/USD-HNL/:amount', async (req, res) => {
    const amount = parseFloat(req.params.amount);
    try {
        // Obtenemos todas las tasas con base USD
        const response = await axios.get(
            `https://api.currencyfreaks.com/v2.0/rates/latest?apikey=${process.env.EXCHANGE_KEY}`
        );
        // La tasa de HNL respecto a USD
        const rateHNL = parseFloat(response.data.rates.HNL);
        const converted = amount * rateHNL;
        res.json({
            from: 'USD',
            to: 'HNL',
            amount,
            converted,
            rate: rateHNL
        });
    } catch (error) {
        res.status(500).json({ error: error.response?.data || error.message });
    }
});


app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
