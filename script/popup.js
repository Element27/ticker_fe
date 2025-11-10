const _optionsContainer = document.getElementById('_options');
const API_URL = 'http://localhost:4271';

// Function to fetch top-volume coins from the API (standardized fields)
async function fetchTopVolumeCoins(limit = 20) {
  try {
    const response = await fetch(`${API_URL}/api/crypto/top-volume?limit=${limit}`);
    if (!response.ok) {
      console.error('Failed to fetch top-volume coins:', response.status);
      return [];
    }
    const data = await response.json();
    if (Array.isArray(data)) return data;
    console.error('Invalid data format received from API');
    return [];
  } catch (error) {
    console.error('Error fetching coins:', error);
    return [];
  }
}

// Function to display coins in the UI
async function displayCoins() {
  _optionsContainer.innerHTML = '<p class="loading">Loading coins...</p>';

  const coins = await fetchTopVolumeCoins();
  console.log("coins", coins)

  if (coins && coins.length > 0) {
    _optionsContainer.innerHTML = '';
    
    // Get all coins for display
    
    
    coins.forEach(coin => {
      const option = document.createElement('div');
      option.classList.add('option');

      // Use the standardized imageUrl if available, otherwise use default
      const imageUrl = coin.imageUrl || '/icons/g111.png';

      option.innerHTML = `
        <div>
          <img src="${imageUrl}" alt="${coin.name || coin.symbol}" />
        </div>
        <p>${coin.name || coin.symbol} (${coin.symbol})</p>
      `;

      _optionsContainer.appendChild(option);
    });
  } else {
    _optionsContainer.innerHTML = '<p class="error">No coins available</p>';
  }
}

// Initialize the display
displayCoins();