validate_password() {
    local pw="$1"
    local min_length="${2:-8}"

    # Laenge
    if [ ${#pw} -lt "$min_length" ]; then
        echo "Mindestens ${min_length} Zeichen erforderlich (aktuell: ${#pw})"
        return 1
    fi

    # Grossbuchstabe
    if ! grep -q '[A-Z]' <<<"$pw"; then
        echo "Mindestens ein Grossbuchstabe (A-Z) erforderlich"
        return 1
    fi

    # Kleinbuchstabe
    if ! grep -q '[a-z]' <<<"$pw"; then
        echo "Mindestens ein Kleinbuchstabe (a-z) erforderlich"
        return 1
    fi

    # Zahl
    if ! grep -q '[0-9]' <<<"$pw"; then
        echo "Mindestens eine Ziffer (0-9) erforderlich"
        return 1
    fi

    return 0
}
