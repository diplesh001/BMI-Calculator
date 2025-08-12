// BMI Calculator Application
class BMICalculator {
    constructor() {
        this.init();
        this.bindEvents();
        this.loadHistory();
        this.registerServiceWorker();
    }

    init() {
        // DOM Elements
        this.form = document.getElementById('bmiForm');
        this.ageInput = document.getElementById('age');
        this.genderSelect = document.getElementById('gender');
        this.heightInput = document.getElementById('height');
        this.heightFtInput = document.getElementById('heightFt');
        this.heightInInput = document.getElementById('heightIn');
        this.weightInput = document.getElementById('weight');
        this.heightFtInDiv = document.getElementById('heightFtIn');
        this.realTimeToggle = document.getElementById('realTimeToggle');
        this.calculateBtn = document.getElementById('calculateBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.results = document.getElementById('results');
        this.bmiNumber = document.getElementById('bmiNumber');
        this.bmiCategory = document.getElementById('bmiCategory');
        this.bmiIndicator = document.getElementById('bmiIndicator');
        this.recommendationText = document.getElementById('recommendationText');
        this.themeToggle = document.getElementById('themeToggle');
        this.accessibilityBtn = document.getElementById('accessibilityBtn');
        this.shareBtn = document.getElementById('shareBtn');
        this.shareModal = document.getElementById('shareModal');
        this.closeModal = document.getElementById('closeModal');
        this.clearHistoryBtn = document.getElementById('clearHistoryBtn');
        this.historyTable = document.getElementById('bmiHistoryTable').getElementsByTagName('tbody')[0];
        this.loadingIndicator = document.getElementById('loadingIndicator');

        // State
        this.currentBMI = null;
        this.currentCategory = null;
        this.heightUnit = 'cm';
        this.weightUnit = 'kg';
        this.bmiHistory = [];
        this.chart = null;

        // Load theme and accessibility settings
        this.loadSettings();
    }

    bindEvents() {
        // Form submission
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        
        // Real-time calculation
        [this.heightInput, this.heightFtInput, this.heightInInput, this.weightInput, this.ageInput].forEach(input => {
            input.addEventListener('input', () => this.handleRealTimeCalculation());
        });
        
        this.genderSelect.addEventListener('change', () => this.handleRealTimeCalculation());

        // Unit toggles
        document.querySelectorAll('.unit-toggle .unit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleUnitToggle(e));
        });

        // Button events
        this.resetBtn.addEventListener('click', () => this.resetForm());
        this.themeToggle.addEventListener('click', () => this.toggleTheme());
        this.accessibilityBtn.addEventListener('click', () => this.toggleAccessibility());
        this.shareBtn.addEventListener('click', () => this.openShareModal());
        this.closeModal.addEventListener('click', () => this.closeShareModal());
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());

        // Share options
        document.querySelectorAll('.share-option').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleShare(e));
        });

        // History tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchHistoryTab(e));
        });

        // Modal close on outside click
        this.shareModal.addEventListener('click', (e) => {
            if (e.target === this.shareModal) {
                this.closeShareModal();
            }
        });

        // Copy link button
        document.getElementById('copyLinkBtn').addEventListener('click', () => this.copyLink());

        // Keyboard navigation
        document.addEventListener('keydown', (e) => this.handleKeydown(e));

        // Install prompt for PWA
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallButton();
        });
    }

    handleSubmit(e) {
        e.preventDefault();
        this.calculateBMI();
    }

    handleRealTimeCalculation() {
        if (this.realTimeToggle.checked) {
            clearTimeout(this.realTimeTimeout);
            this.realTimeTimeout = setTimeout(() => {
                if (this.isFormValid()) {
                    this.calculateBMI(false); // Don't save to history for real-time
                }
            }, 500);
        }
    }

    handleUnitToggle(e) {
        const toggleGroup = e.target.closest('.unit-toggle');
        const input = e.target.closest('.input-with-toggle').querySelector('input');
        const newUnit = e.target.dataset.unit;
        const isHeight = input.id === 'height';

        // Update active button
        toggleGroup.querySelectorAll('.unit-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        e.target.classList.add('active');

        if (isHeight) {
            this.handleHeightUnitToggle(newUnit, input.value);
        } else {
            this.handleWeightUnitToggle(newUnit, input.value);
        }
    }

    handleHeightUnitToggle(newUnit, currentValue) {
        if (newUnit === 'ft' && this.heightUnit === 'cm') {
            // Convert cm to ft/in
            if (currentValue) {
                const totalInches = parseFloat(currentValue) / 2.54;
                const feet = Math.floor(totalInches / 12);
                const inches = Math.round(totalInches % 12);
                this.heightFtInput.value = feet;
                this.heightInInput.value = inches;
            }
            this.heightFtInDiv.classList.remove('hidden');
            this.heightInput.style.display = 'none';
        } else if (newUnit === 'cm' && this.heightUnit === 'ft') {
            // Convert ft/in to cm
            const feet = parseFloat(this.heightFtInput.value) || 0;
            const inches = parseFloat(this.heightInInput.value) || 0;
            const totalInches = feet * 12 + inches;
            const cm = Math.round(totalInches * 2.54);
            this.heightInput.value = cm;
            this.heightFtInDiv.classList.add('hidden');
            this.heightInput.style.display = 'block';
        }
        this.heightUnit = newUnit;
    }

    handleWeightUnitToggle(newUnit, currentValue) {
        if (newUnit !== this.weightUnit && currentValue) {
            if (newUnit === 'lbs' && this.weightUnit === 'kg') {
                // Convert kg to lbs
                this.weightInput.value = Math.round(parseFloat(currentValue) * 2.20462);
            } else if (newUnit === 'kg' && this.weightUnit === 'lbs') {
                // Convert lbs to kg
                this.weightInput.value = Math.round(parseFloat(currentValue) / 2.20462 * 10) / 10;
            }
        }
        this.weightUnit = newUnit;
    }

    isFormValid() {
        const height = this.getHeightInCm();
        const weight = this.getWeightInKg();
        return height > 0 && weight > 0;
    }

    getHeightInCm() {
        if (this.heightUnit === 'cm') {
            return parseFloat(this.heightInput.value) || 0;
        } else {
            const feet = parseFloat(this.heightFtInput.value) || 0;
            const inches = parseFloat(this.heightInInput.value) || 0;
            const totalInches = feet * 12 + inches;
            return totalInches * 2.54;
        }
    }

    getWeightInKg() {
        const weight = parseFloat(this.weightInput.value) || 0;
        if (this.weightUnit === 'kg') {
            return weight;
        } else {
            return weight / 2.20462;
        }
    }

    calculateBMI(saveToHistory = true) {
        if (!this.isFormValid()) {
            this.showError('Please enter valid height and weight values.');
            return;
        }

        this.showLoading(true);

        // Simulate calculation delay for better UX
        setTimeout(() => {
            const height = this.getHeightInCm();
            const weight = this.getWeightInKg();
            const age = parseInt(this.ageInput.value) || 25;
            const gender = this.genderSelect.value;

            // Calculate BMI
            const heightInMeters = height / 100;
            const bmi = weight / (heightInMeters * heightInMeters);
            
            this.currentBMI = Math.round(bmi * 10) / 10;
            this.currentCategory = this.getBMICategory(this.currentBMI);

            // Display results with animation
            this.displayResults();

            // Save to history
            if (saveToHistory) {
                this.saveBMIToHistory(this.currentBMI, this.currentCategory, weight, height, age, gender);
            }

            this.showLoading(false);
        }, 800);
    }

    getBMICategory(bmi) {
        if (bmi < 18.5) return 'underweight';
        if (bmi < 25) return 'normal';
        if (bmi < 30) return 'overweight';
        return 'obese';
    }

    displayResults() {
        // Show results section
        this.results.classList.remove('hidden');

        // Animate BMI number
        this.animateNumber(this.bmiNumber, 0, this.currentBMI, 1500);

        // Update category
        const categoryText = this.getCategoryText(this.currentCategory);
        this.bmiCategory.textContent = categoryText;

        // Update colors
        this.updateResultColors(this.currentCategory);

        // Generate recommendations
        this.generateRecommendations();

        // Scroll to results
        this.results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    getCategoryText(category) {
        const categories = {
            underweight: 'Underweight',
            normal: 'Normal Weight',
            overweight: 'Overweight',
            obese: 'Obese'
        };
        return categories[category] || 'Normal Weight';
    }

    updateResultColors(category) {
        // Remove all category classes
        ['underweight', 'normal', 'overweight', 'obese'].forEach(cat => {
            this.bmiCategory.classList.remove(`bmi-${cat}`);
            this.bmiNumber.classList.remove(`bmi-${cat}`);
        });

        // Add current category class
        this.bmiCategory.classList.add(`bmi-${category}`);
        this.bmiNumber.classList.add(`bmi-${category}`);
    }

    animateNumber(element, start, end, duration) {
        const startTime = performance.now();
        const startValue = start;
        const endValue = end;

        function update(currentTime) {
            const elapsedTime = currentTime - startTime;
            const progress = Math.min(elapsedTime / duration, 1);
            
            // Easing function
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            
            const currentValue = startValue + (endValue - startValue) * easeProgress;
            element.textContent = currentValue.toFixed(1);

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }

    generateRecommendations() {
        const age = parseInt(this.ageInput.value) || 25;
        const gender = this.genderSelect.value;
        const category = this.currentCategory;

        const recommendations = this.getRecommendations(category, age, gender);
        
        let html = '<ul>';
        recommendations.forEach(rec => {
            html += `<li>${rec}</li>`;
        });
        html += '</ul>';

        this.recommendationText.innerHTML = html;
    }

    getRecommendations(category, age, gender) {
        const baseRecommendations = {
            underweight: [
                'Consider consulting a healthcare professional to rule out underlying health issues',
                'Focus on nutrient-dense, high-calorie foods like nuts, seeds, and healthy oils',
                'Incorporate strength training to build muscle mass',
                'Eat frequent, smaller meals throughout the day',
                'Consider protein supplements if approved by your doctor'
            ],
            normal: [
                'Maintain your current healthy lifestyle habits',
                'Continue regular physical activity (150+ minutes moderate exercise per week)',
                'Focus on a balanced diet with plenty of fruits and vegetables',
                'Stay hydrated with 8+ glasses of water daily',
                'Get adequate sleep (7-9 hours per night)'
            ],
            overweight: [
                'Create a moderate caloric deficit through diet and exercise',
                'Increase physical activity to 200+ minutes per week',
                'Focus on portion control and mindful eating',
                'Include more fiber-rich foods to increase satiety',
                'Consider consulting a registered dietitian for personalized guidance'
            ],
            obese: [
                'Consult with healthcare professionals for a comprehensive weight management plan',
                'Start with low-impact exercises like walking or swimming',
                'Focus on sustainable dietary changes rather than restrictive diets',
                'Consider behavioral therapy or support groups',
                'Monitor for obesity-related health conditions regularly'
            ]
        };

        let recommendations = [...baseRecommendations[category]];

        // Add age-specific recommendations
        if (age >= 50) {
            recommendations.push('Include weight-bearing exercises to maintain bone density');
            recommendations.push('Consider vitamin D and calcium supplementation');
        }

        // Add gender-specific recommendations
        if (gender === 'female') {
            recommendations.push('Ensure adequate iron intake, especially if menstruating');
            if (age >= 40) {
                recommendations.push('Monitor hormonal changes that may affect weight');
            }
        }

        return recommendations.slice(0, 5); // Return top 5 recommendations
    }

    saveBMIToHistory(bmi, category, weight, height, age, gender) {
        const entry = {
            date: new Date().toISOString(),
            bmi: bmi,
            category: category,
            weight: Math.round(weight * 10) / 10,
            height: Math.round(height),
            age: age,
            gender: gender,
            weightUnit: this.weightUnit,
            heightUnit: this.heightUnit
        };

        this.bmiHistory.unshift(entry);
        
        // Keep only last 50 entries
        if (this.bmiHistory.length > 50) {
            this.bmiHistory = this.bmiHistory.slice(0, 50);
        }

        this.saveHistoryToStorage();
        this.updateHistoryDisplay();
    }

    saveHistoryToStorage() {
        try {
            localStorage.setItem('bmiHistory', JSON.stringify(this.bmiHistory));
        } catch (error) {
            console.warn('Could not save history to localStorage:', error);
        }
    }

    loadHistory() {
        try {
            const saved = localStorage.getItem('bmiHistory');
            if (saved) {
                this.bmiHistory = JSON.parse(saved);
                this.updateHistoryDisplay();
            }
        } catch (error) {
            console.warn('Could not load history from localStorage:', error);
            this.bmiHistory = [];
        }
    }

    updateHistoryDisplay() {
        this.updateHistoryTable();
        this.updateHistoryChart();
    }

    updateHistoryTable() {
        this.historyTable.innerHTML = '';

        if (this.bmiHistory.length === 0) {
            const row = this.historyTable.insertRow();
            const cell = row.insertCell(0);
            cell.colSpan = 4;
            cell.textContent = 'No BMI calculations yet. Calculate your first BMI above!';
            cell.style.textAlign = 'center';
            cell.style.fontStyle = 'italic';
            cell.style.color = 'var(--text-secondary)';
            return;
        }

        this.bmiHistory.slice(0, 20).forEach(entry => {
            const row = this.historyTable.insertRow();
            const date = new Date(entry.date);
            
            row.insertCell(0).textContent = date.toLocaleDateString();
            row.insertCell(1).textContent = entry.bmi.toFixed(1);
            
            const categoryCell = row.insertCell(2);
            categoryCell.textContent = this.getCategoryText(entry.category);
            categoryCell.className = `bmi-${entry.category}`;
            
            const weightText = entry.weightUnit === 'kg' 
                ? `${entry.weight} kg` 
                : `${Math.round(entry.weight * 2.20462)} lbs`;
            row.insertCell(3).textContent = weightText;
        });
    }

    updateHistoryChart() {
        if (this.chart) {
            this.chart.destroy();
        }

        if (this.bmiHistory.length === 0) {
            return;
        }

        const ctx = document.getElementById('bmiChart').getContext('2d');
        const last30Days = this.bmiHistory.slice(0, 30).reverse();
        
        const labels = last30Days.map(entry => {
            const date = new Date(entry.date);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        
        const data = last30Days.map(entry => entry.bmi);

        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'BMI',
                    data: data,
                    borderColor: 'rgb(59, 130, 246)',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: 'rgb(59, 130, 246)',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: 'white',
                        bodyColor: 'white',
                        cornerRadius: 8,
                        displayColors: false,
                        callbacks: {
                            label: function(context) {
                                const bmi = context.parsed.y;
                                const category = bmi < 18.5 ? 'Underweight' :
                                               bmi < 25 ? 'Normal' :
                                               bmi < 30 ? 'Overweight' : 'Obese';
                                return `BMI: ${bmi.toFixed(1)} (${category})`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        min: Math.max(0, Math.min(...data) - 2),
                        max: Math.max(...data) + 2,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            color: 'var(--text-secondary)'
                        }
                    },
                    x: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            color: 'var(--text-secondary)',
                            maxTicksLimit: 7
                        }
                    }
                },
                elements: {
                    point: {
                        hoverRadius: 8
                    }
                }
            }
        });
    }

    switchHistoryTab(e) {
        const tabName = e.target.closest('.tab-btn').dataset.tab;
        
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        e.target.closest('.tab-btn').classList.add('active');

        // Update content
        document.querySelectorAll('.history-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`history${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`).classList.add('active');

        // Resize chart if needed
        if (tabName === 'chart' && this.chart) {
            setTimeout(() => this.chart.resize(), 100);
        }
    }

    clearHistory() {
        if (this.bmiHistory.length === 0) {
            return;
        }

        if (confirm('Are you sure you want to clear all BMI history? This cannot be undone.')) {
            this.bmiHistory = [];
            this.saveHistoryToStorage();
            this.updateHistoryDisplay();
            this.showNotification('BMI history cleared successfully!', 'success');
        }
    }

    resetForm() {
        this.form.reset();
        this.results.classList.add('hidden');
        this.ageInput.value = '';
        this.heightInput.value = '';
        this.heightFtInput.value = '';
        this.heightInInput.value = '';
        this.weightInput.value = '';
        
        // Reset units to default
        document.querySelectorAll('.unit-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector('[data-unit="cm"]').classList.add('active');
        document.querySelector('[data-unit="kg"]').classList.add('active');
        
        this.heightUnit = 'cm';
        this.weightUnit = 'kg';
        this.heightFtInDiv.classList.add('hidden');
        this.heightInput.style.display = 'block';
        
        this.currentBMI = null;
        this.currentCategory = null;
    }

    openShareModal() {
        if (!this.currentBMI) {
            this.showError('Calculate your BMI first to share results.');
            return;
        }
        this.shareModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    closeShareModal() {
        this.shareModal.classList.add('hidden');
        document.body.style.overflow = '';
    }

    handleShare(e) {
        const platform = e.target.closest('.share-option').dataset.platform;
        if (!platform) return;

        const shareText = this.generateShareText();
        const shareUrl = window.location.href;

        const shareUrls = {
            whatsapp: `https://wa.me/?text=${encodeURIComponent(shareText)}`,
            twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
            email: `mailto:?subject=${encodeURIComponent('My BMI Results')}&body=${encodeURIComponent(shareText + '\n\n' + shareUrl)}`
        };

        if (shareUrls[platform]) {
            window.open(shareUrls[platform], '_blank');
            this.closeShareModal();
        }
    }

    generateShareText() {
        const categoryText = this.getCategoryText(this.currentCategory);
        return `I just calculated my BMI: ${this.currentBMI} (${categoryText}) using this professional BMI Calculator! 💪`;
    }

    copyLink() {
        const shareText = this.generateShareText();
        const textToCopy = `${shareText}\n\n${window.location.href}`;

        if (navigator.clipboard) {
            navigator.clipboard.writeText(textToCopy).then(() => {
                this.showNotification('Link copied to clipboard!', 'success');
                this.closeShareModal();
            }).catch(() => {
                this.fallbackCopyTextToClipboard(textToCopy);
            });
        } else {
            this.fallbackCopyTextToClipboard(textToCopy);
        }
    }

    fallbackCopyTextToClipboard(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        try {
            const successful = document.execCommand('copy');
            if (successful) {
                this.showNotification('Link copied to clipboard!', 'success');
                this.closeShareModal();
            } else {
                this.showError('Unable to copy link. Please copy manually.');
            }
        } catch (err) {
            this.showError('Unable to copy link. Please copy manually.');
        }

        document.body.removeChild(textArea);
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        // Update icon
        const icon = this.themeToggle.querySelector('i');
        icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        
        // Update chart colors if it exists
        if (this.chart) {
            this.updateHistoryChart();
        }
    }

    toggleAccessibility() {
        document.body.classList.toggle('large-text');
        const isLargeText = document.body.classList.contains('large-text');
        localStorage.setItem('largeText', isLargeText);
        
        this.showNotification(
            isLargeText ? 'Large text enabled' : 'Large text disabled',
            'success'
        );
    }

    loadSettings() {
        // Load theme
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        const icon = this.themeToggle.querySelector('i');
        icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        
        // Load accessibility settings
        const largeText = localStorage.getItem('largeText') === 'true';
        if (largeText) {
            document.body.classList.add('large-text');
        }
    }

    handleKeydown(e) {
        // ESC to close modal
        if (e.key === 'Escape' && !this.shareModal.classList.contains('hidden')) {
            this.closeShareModal();
        }
        
        // Enter to calculate (if form is focused)
        if (e.key === 'Enter' && document.activeElement.closest('#bmiForm')) {
            e.preventDefault();
            this.calculateBMI();
        }
    }

    showLoading(show) {
        if (show) {
            this.loadingIndicator.classList.remove('hidden');
        } else {
            this.loadingIndicator.classList.add('hidden');
        }
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Style the notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '15px 20px',
            borderRadius: '8px',
            color: 'white',
            fontWeight: '500',
            zIndex: '9999',
            transform: 'translateX(100%)',
            transition: 'transform 0.3s ease-out',
            maxWidth: '300px',
            wordWrap: 'break-word'
        });

        // Set background color based on type
        const colors = {
            success: '#10B981',
            error: '#EF4444',
            warning: '#F59E0B',
            info: '#3B82F6'
        };
        notification.style.backgroundColor = colors[type] || colors.info;

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Remove after delay
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    showInstallButton() {
        // Create install button if it doesn't exist
        if (!document.getElementById('installBtn')) {
            const installBtn = document.createElement('button');
            installBtn.id = 'installBtn';
            installBtn.innerHTML = '<i class="fas fa-download"></i> Install App';
            installBtn.className = 'btn btn-primary install-btn';
            installBtn.style.cssText = `
                position: fixed;
                bottom: 20px;
                right: 20px;
                z-index: 1000;
                box-shadow: var(--shadow-heavy);
            `;
            
            installBtn.addEventListener('click', () => {
                if (this.deferredPrompt) {
                    this.deferredPrompt.prompt();
                    this.deferredPrompt.userChoice.then((choiceResult) => {
                        if (choiceResult.outcome === 'accepted') {
                            this.showNotification('App installed successfully!', 'success');
                        }
                        this.deferredPrompt = null;
                        installBtn.remove();
                    });
                }
            });
            
            document.body.appendChild(installBtn);
            
            // Auto-hide after 10 seconds
            setTimeout(() => {
                if (installBtn.parentNode) {
                    installBtn.remove();
                }
            }, 10000);
        }
    }

    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('/sw.js');
                console.log('ServiceWorker registered successfully:', registration.scope);
                
                // Listen for updates
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            this.showUpdateNotification();
                        }
                    });
                });
            } catch (error) {
                console.log('ServiceWorker registration failed:', error);
            }
        }
    }

    showUpdateNotification() {
        const updateNotification = document.createElement('div');
        updateNotification.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <span>New version available!</span>
                <button id="updateBtn" style="padding: 5px 10px; background: white; color: var(--primary-color); border: none; border-radius: 4px; cursor: pointer;">Update</button>
            </div>
        `;
        updateNotification.className = 'notification notification-info';
        
        Object.assign(updateNotification.style, {
            position: 'fixed',
            bottom: '20px',
            left: '20px',
            right: '20px',
            padding: '15px',
            background: 'var(--primary-color)',
            color: 'white',
            borderRadius: '8px',
            zIndex: '9999',
            textAlign: 'center'
        });

        document.body.appendChild(updateNotification);

        document.getElementById('updateBtn').addEventListener('click', () => {
            window.location.reload();
        });
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new BMICalculator();
});

// Handle online/offline status
window.addEventListener('online', () => {
    document.querySelector('.container').style.opacity = '1';
});

window.addEventListener('offline', () => {
    document.querySelector('.container').style.opacity = '0.8';
});