const button = document.getElementById("loadUser");
const card = document.getElementById("userCard");

button.addEventListener("click", async () => {
  button.disabled = true;
  button.textContent = "Loading...";
  card.innerHTML = "";

  try {
    const response = await fetch("/api/random-user");
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to fetch user data");
    }
    const user = data;

    let countryInfo = "";
    if (user.countryData) {
      let exchangeInfo = "";
      if (user.countryData.exchangeRates) {
        exchangeInfo = `
          <p><strong>Exchange Rates:</strong></p>
          <p class="exchange-rate">1 ${
            user.countryData.exchangeRates.base
          } = ${user.countryData.exchangeRates.usd.toFixed(2)} USD</p>
          <p class="exchange-rate">1 ${
            user.countryData.exchangeRates.base
          } = ${user.countryData.exchangeRates.kzt.toFixed(2)} KZT</p>
        `;
      }

      countryInfo = `
        <div class="country-info">
          <h3>Country Information</h3>
          <p><strong>Country:</strong> ${user.countryData.name}</p>
          <p><strong>Capital:</strong> ${user.countryData.capital}</p>
          <p><strong>Official Language(s):</strong> ${user.countryData.languages.join(
            ", "
          )}</p>
          <p><strong>Currency:</strong> ${user.countryData.currencies
            .map((c) => `${c.name} (${c.code})`)
            .join(", ")}</p>
          ${exchangeInfo}
          ${
            user.countryData.flag
              ? `<img src="${user.countryData.flag}" alt="Flag of ${user.countryData.name}" class="flag">`
              : ""
          }
        </div>
      `;
    }
    
    let newsInfo = "";
    if (user.newsHeadlines && user.newsHeadlines.length > 0) {
      newsInfo = `
        <div class="news-section">
          <h3>Latest News from ${
            user.countryData ? user.countryData.name : user.country
          }</h3>
          <div class="news-container">
            ${user.newsHeadlines
              .map(
                (article) => `
              <div class="news-card">
                ${
                  article.urlToImage
                    ? `<img src="${article.urlToImage}" alt="News image" class="news-image">`
                    : ""
                }
                <div class="news-content">
                  <h4 class="news-title">
                    <a href="${
                      article.url
                    }" target="_blank" rel="noopener noreferrer">${
                  article.title
                }</a>
                  </h4>
                  ${
                    article.description
                      ? `<p class="news-description">${article.description}</p>`
                      : ""
                  }
                  <p class="news-source">Source: ${article.source}</p>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    }

    card.innerHTML = `
            <div class="card">
                <img src="${user.picture}" alt="Profile picture of ${
      user.firstName
    } ${user.lastName}">
                <h2>${user.firstName} ${user.lastName}</h2>
                <p><strong>Gender:</strong> ${user.gender}</p>
                <p><strong>Age:</strong> ${user.age}</p>
                <p><strong>Date of Birth:</strong> ${new Date(
                  user.dob
                ).toLocaleDateString()}</p>
                <p><strong>City:</strong> ${user.city}</p>
                <p><strong>Country:</strong> ${user.country}</p>
                <p><strong>Address:</strong> ${user.address}</p>
                ${countryInfo}
                ${newsInfo}
            </div>
        `;
  } catch (error) {
    console.error("Error:", error);
    card.innerHTML =
      '<p class="error">Failed to load user. Please try again.</p>';
  } finally {
    button.disabled = false;
    button.textContent = "Get Random User";
  }
});
