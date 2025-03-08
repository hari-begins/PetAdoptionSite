// Get the URL parameters
const urlParams = new URLSearchParams(window.location.search);
const petName = urlParams.get('name');
const petImage = urlParams.get('image');
const petBreed = urlParams.get('breed');
const petAge = urlParams.get('age');
const petType = urlParams.get('type');
const petDescription = urlParams.get('description');

console.log(petType);

// Set pet details dynamically
if (petName && petImage && petBreed && petAge && petDescription) {
    document.getElementById('pet-name').innerText = petName;
    document.getElementById('pet-image').src = petImage;
    document.getElementById('pet-image').alt = petName;
    document.getElementById('pet-breed').innerText = `Breed: ${petBreed}`;
    document.getElementById('pet-age').innerText = `Age: ${petAge}`;
    document.getElementById('pet-description').innerText = `${petName} is a friendly and energetic ${petType} who loves to play fetch and go for long walks. He is looking for a loving home!`;
}

const adoptButton = document.querySelector('.adopt-button');
if (petName && petImage && petBreed && petAge && petDescription) {
    adoptButton.href = `adoption.html?name=${encodeURIComponent(petName)}&image=${encodeURIComponent(petImage)}&breed=${encodeURIComponent(petBreed)}&age=${encodeURIComponent(petAge)}&description=${encodeURIComponent(petDescription)}`;
}
