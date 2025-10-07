const _optionsContainer = document.getElementById('_options');


function scrollOptions() {

  _optionsContainer.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const option = document.createElement('div');
    option.classList.add('option');
    option.innerHTML = `
      <div>
        <img src="/icons/g111.png" />
      </div>
      <p>Item Name</p>
    `;
    _optionsContainer.appendChild(option);
  }
}


scrollOptions();