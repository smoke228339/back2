require("dotenv").config();
const express = require("express");
const REST_COUNTRIES_API_KEY = process.env.REST_COUNTRIES_API_KEY;
const EXCHANGE_RATE_API_KEY = process.env.EXCHANGE_RATE_API_KEY;
const NEWS_API_KEY = process.env.NEWS_API_KEY;

const PORT = process.env.PORT || 3000;
const app = express();

app.use(express.static("public"));
app.use(express.json());

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/views/index.html");
});

app.get("/test", async (req, res) => {
  try {
    const response = await fetch("https://httpbin.org/get");
    const data = await response.json();
    res.json({ success: true, data });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

app.get("/api/random-user", async (req, res) => {
  let attempts = 0;
  const maxAttempts = 3;
  while (attempts < maxAttempts) {
    try {
      const response = await fetch("https://randomuser.me/api/");
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();

      const user = data.results[0];

      const result = {
        firstName: user.name.first,
        lastName: user.name.last,
        gender: user.gender,
        picture: user.picture.large,
        age: user.dob.age,
        dob: user.dob.date,
        city: user.location.city,
        country: user.location.country,
        address: `${user.location.street.name}, ${user.location.street.number}`,
      };

      try {
        const countryResponse = await fetch(
          `https://restcountries.com/v3.1/name/${encodeURIComponent(
            user.location.country
          )}`
        );
        if (countryResponse.ok) {
          const countryData = await countryResponse.json();
          if (countryData && countryData.length > 0) {
            const country = countryData[0];
            result.countryData = {
              name:
                country.name?.common ||
                country.name?.official ||
                user.location.country,
              capital: country.capital?.[0],
              languages: country.languages
                ? Object.values(country.languages)
                : [],
              currencies: country.currencies
                ? Object.keys(country.currencies).map((code) => ({
                    code,
                    name: country.currencies[code].name,
                    symbol: country.currencies[code].symbol,
                  }))
                : [],
              flag: country.flags?.svg || country.flags?.png || null,
            };
          } else {
            result.countryData = null;
          }
        } else {
          result.countryData = null;
        }
      } catch (countryError) {
        console.error("Error fetching country data:", countryError.message);
        result.countryData = null;
      }

      if (
        result.countryData &&
        result.countryData.currencies &&
        result.countryData.currencies.length > 0
      ) {
        try {
          const baseCurrency = result.countryData.currencies[0].code;
          const exchangeResponse = await fetch(
            `https://v6.exchangerate-api.com/v6/${EXCHANGE_RATE_API_KEY}/latest/${baseCurrency}`
          );
          if (exchangeResponse.ok) {
            const exchangeData = await exchangeResponse.json();
            if (
              exchangeData.result === "success" &&
              exchangeData.conversion_rates
            ) {
              const usdRate = exchangeData.conversion_rates.USD;
              const kztRate = exchangeData.conversion_rates.KZT;
              result.countryData.exchangeRates = {
                base: baseCurrency,
                usd: usdRate,
                kzt: kztRate,
              };
            } else {
              result.countryData.exchangeRates = null;
            }
          } else {
            result.countryData.exchangeRates = null;
          }
        } catch (exchangeError) {
          console.error(
            "Error fetching exchange rates:",
            exchangeError.message
          );
          result.countryData.exchangeRates = null;
        }
      }

      if (result.countryData) {
        try {
          const newsResponse = await fetch(
            `https://newsapi.org/v2/everything?q="${result.countryData.name}"&language=en&sortBy=publishedAt&pageSize=5&apiKey=${NEWS_API_KEY}`
          );
          if (newsResponse.ok) {
            const newsData = await newsResponse.json();
            if (newsData.status === "ok" && newsData.articles) {
              result.newsHeadlines = newsData.articles.map((article) => ({
                title: article.title,
                description: article.description,
                url: article.url,
                urlToImage: article.urlToImage,
                source: article.source.name,
                publishedAt: article.publishedAt,
              }));
            } else {
              result.newsHeadlines = [];
            }
          } else {
            result.newsHeadlines = [];
          }
        } catch (newsError) {
          console.error("Error fetching news:", newsError.message);
          result.newsHeadlines = [];
        }
      }

      res.json(result);
      return;
    } catch (error) {
      console.error("Error fetching user:", error.message);
      attempts++;
      if (attempts >= maxAttempts) {
        res.status(500).json({ error: "Failed to load user" });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }
});

app.listen(PORT, () => {
  console.log(`Server running on: http://localhost:${PORT}`);
});
