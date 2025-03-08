    const urlParams = new URLSearchParams(window.location.search);
    const petName = urlParams.get('name');
    const petImage = urlParams.get('image');
    const petBreed = urlParams.get('breed');
    const petAge = urlParams.get('age');
    const petDescription = urlParams.get('description');

    if (petName && petImage && petBreed && petAge && petDescription) {
        document.querySelector('.pet-image img').src = petImage;
        document.querySelector('.pet-image img').alt = petName;
        document.querySelector('.pet-details h2').innerText = petName;
        document.querySelector('.pet-details p:nth-of-type(1)').innerHTML = `<strong>Breed:</strong> ${petBreed}`;
        document.querySelector('.pet-details p:nth-of-type(2)').innerHTML = `<strong>Age:</strong> ${petAge}`;
        document.querySelector('.pet-details p:nth-of-type(3)').innerHTML = petDescription;
    }
