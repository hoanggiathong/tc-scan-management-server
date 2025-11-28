function formatLicense(plate) {
    const t = plate.split('-').join('')
    return t.substring(0, 3) + '-' + t.substring(3)
}

module.exports = {
    formatLicense,
}