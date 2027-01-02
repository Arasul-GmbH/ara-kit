#!/bin/bash
# A fresh Ubuntu server as a VM, for fresh-server.mjs. Needs root, KVM and qemu; for a throwaway
# runner of the CI only. The VM keeps running when this script is through.
#
#   fresh-server-vm.sh <firma|miete> <public key> <folder>
#
#   firma  a server in the office: 192.168.77.10, one ordinary user with sudo and the SSH key
#   miete  a rented server: public address, only root with the SSH key, 2 cores and 4 GB
#
# The runner is the computer the kit runs on. 203.0.113.0/24 is an address range for documentation: it
# does not exist on the internet, and kit and installer take it as public.
#
# === deutsch ===
# Ein frischer Ubuntu-Server als VM, für fresh-server.mjs: im Büro oder gemietet. Nur für einen
# Wegwerf-Läufer der CI. Die VM läuft weiter, wenn das Skript fertig ist.
set -euo pipefail
kind="${1:?firma or miete}"; key="$(cat "${2:?public key}")"; dir="${3:?folder}"
mkdir -p "$dir"; cd "$dir"
case "$kind" in
  firma) host=192.168.77.10; gate=192.168.77.1; user=arasul; cores=4; memory=8192
    users="  - name: arasul
    uid: 1000
    groups: [sudo]
    shell: /bin/bash
    sudo: 'ALL=(ALL) NOPASSWD:ALL'
    ssh_authorized_keys: ['$key']" ;;
  miete) host=203.0.113.10; gate=203.0.113.1; user=root; cores=2; memory=4096
    users="  - name: root
    ssh_authorized_keys: ['$key']" ;;
  *) echo "firma or miete, not $kind" >&2; exit 2 ;;
esac

ip link add kitnet type bridge
ip addr add "$gate/24" dev kitnet
ip tuntap add kitcard mode tap
ip link set kitcard master kitnet up
ip link set kitnet up
sysctl -qw net.ipv4.ip_forward=1
iptables -I FORWARD -i kitnet -j ACCEPT
iptables -I FORWARD -o kitnet -j ACCEPT
iptables -t nat -A POSTROUTING -s "$gate/24" ! -d "$gate/24" -j MASQUERADE

image=ubuntu-24.04-server-cloudimg-amd64.img
source=https://cloud-images.ubuntu.com/releases/noble/release
curl -fsSL --retry 3 -o "$image" "$source/$image"
curl -fsSL --retry 3 -o sums "$source/SHA256SUMS"
grep -F "$image" sums | sha256sum -c -
qemu-img create -q -f qcow2 -b "$dir/$image" -F qcow2 disk.qcow2 60G

cat > user-data <<YAML
#cloud-config
hostname: server
disable_root: false
users:
$users
YAML
cat > network-config <<YAML
version: 2
ethernets:
  card:
    match: {name: "en*"}
    addresses: [$host/24]
    routes: [{to: default, via: $gate}]
    nameservers: {addresses: [1.1.1.1, 8.8.8.8]}
YAML
echo 'instance-id: fresh-server' > meta-data
cloud-localds --network-config=network-config seed.img user-data meta-data
qemu-system-x86_64 -enable-kvm -cpu host -smp "$cores" -m "$memory" -display none -serial "file:$dir/console.log" \
  -drive "file=$dir/disk.qcow2,if=virtio,discard=unmap" -drive "file=$dir/seed.img,if=virtio,format=raw" \
  -netdev tap,id=n,ifname=kitcard,script=no,downscript=no -device virtio-net-pci,netdev=n \
  -daemonize -pidfile "$dir/qemu.pid"
for _ in $(seq 60); do
  if timeout 3 bash -c "</dev/tcp/$host/22" 2>/dev/null; then echo "$user@$host answers"; chmod -R a+rX "$dir"; exit 0; fi
  sleep 5
done
tail -60 console.log; echo "The VM does not answer." >&2; exit 1
