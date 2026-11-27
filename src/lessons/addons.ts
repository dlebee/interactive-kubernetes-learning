import type { Lesson } from './types.ts'
import { $ } from '../ui/dom.ts'
import { autoplay, caption, status } from '../ui/anim.ts'

export const addons: Lesson = {
  id: 'addons',
  title: 'Add-ons',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics</span>
      <h1><span class="grad-text">Add-ons</span></h1>
      <p class="lead">A fresh cluster runs Pods, Services and Deployments. Almost everything else people rely on is an
      <strong>add-on</strong>: software you install into the cluster to give it new abilities.</p>

      <h2 id="addons-what"><span class="step">1</span>What an add-on looks like</h2>
      <p>Most add-ons are built the same way you've already seen: a few <strong>CRDs</strong> that add new kinds of
      objects, plus a <strong>controller</strong> running in the cluster that acts on them (see
      <a href="#/crd">Custom resources</a>). They usually live in their own namespace, and are installed with
      <strong>Helm</strong>, a package manager for Kubernetes.</p>

      <h2 id="addons-common"><span class="step">2</span>Ones you'll meet everywhere</h2>
      <table class="simple">
        <thead><tr><th>Add-on</th><th>What it adds</th></tr></thead>
        <tbody>
          <tr><td><a href="#/cert-manager">cert-manager</a></td><td>HTTPS certificates, ordered and renewed automatically.</td></tr>
          <tr><td>ExternalDNS</td><td>Public DNS records created from your Services and Ingresses.</td></tr>
          <tr><td><a href="#/ingress-controllers">An Ingress controller</a> or <a href="#/gateway-impls">Gateway</a></td><td>A way for outside traffic to get in.</td></tr>
          <tr><td><a href="#/metrics-server">metrics-server</a></td><td>CPU and memory usage, for <code>kubectl top</code> and autoscaling.</td></tr>
          <tr><td>Prometheus</td><td>Monitoring: metrics over time, alerts, dashboards.</td></tr>
        </tbody>
      </table>
      <p>Managed clusters often come with a few already installed. Everything else is your choice.</p>
      <p>Next: the Ingress controllers you can choose from.</p>
    `
  },
}

export const metricsServer: Lesson = {
  id: 'metrics-server',
  title: 'metrics-server',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Add-ons</span>
      <h1><span class="grad-text">metrics-server</span></h1>
      <p class="lead">A small add-on that collects how much CPU and memory every Pod and node is using right now, and
      serves it through the <strong>Metrics API</strong>. Two things depend on it: <code>kubectl top</code>, and
      autoscaling on CPU or memory.</p>

      <h2 id="ms-have"><span class="step">1</span>Do you already have it?</h2>
      <p>Many managed clusters install it for you, AKS among them. Check before installing:</p>
      <pre class="code">$ kubectl get apiservice v1beta1.metrics.k8s.io
NAME                     SERVICE                      AVAILABLE   AGE
v1beta1.metrics.k8s.io   kube-system/metrics-server   True        30d</pre>
      <p><code>True</code> means it's there and working. If <code>kubectl top nodes</code> answers
      <code>error: Metrics API not available</code>, it's missing.</p>

      <h2 id="ms-install"><span class="step">2</span>Installing it</h2>
      <p>With the official manifest, in one command:</p>
      <pre class="code">$ kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml</pre>
      <p>Or with its Helm chart, which is easier to manage with <a href="#/argocd">Argo CD</a> like your other add-ons:</p>
      <pre>$ helm repo add metrics-server https://kubernetes-sigs.github.io/metrics-server/
$ helm upgrade --install metrics-server metrics-server/metrics-server \\
    --namespace kube-system</pre>
      <p>On minikube, it's built in: <code>minikube addons enable metrics-server</code>.</p>

      <div class="callout warn">
        <span class="callout-title">Local clusters and certificates</span>
        metrics-server checks each node's certificate. On some local clusters, like kind, those certificates aren't signed
        by the cluster, and it fails to start. Adding the <code>--kubelet-insecure-tls</code> argument skips the check:
        fine on your laptop, never in production.
      </div>

      <h2 id="ms-use"><span class="step">3</span>Using it</h2>
      <p>A minute after it starts, <a href="#/cli-look#look-top"><code>kubectl top</code></a> works, and so does the
      Horizontal Pod Autoscaler. Compare what Pods <em>use</em> with what they <em>request</em> in
      <a href="#/resources">Requests & limits</a>.</p>
      <p>It only keeps the latest numbers: no history, no graphs, no alerts. That's what a monitoring stack like
      Prometheus is for. See the
      <a href="https://github.com/kubernetes-sigs/metrics-server" target="_blank" rel="noopener">metrics-server project</a>.</p>
      <p>Next: security, starting with ServiceAccounts.</p>
    `
  },
}

const link = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`
type Cost = 'free' | 'both' | 'paid'
type Row = [name: string, what: string, cost: Cost, costNote: string, license: string, note: string]
/** Installable projects: what you pay, and the license. */
const table = (items: Row[]) => `
  <table class="simple projects">
    <thead><tr><th>Project</th><th>What it is</th><th>Cost</th><th>License</th><th>Good to know</th></tr></thead>
    <tbody>${items
      .map(([n, w, c, cn, l, g]) => `<tr><td>${n}</td><td>${w}</td><td>${c === 'free' ? 'Free' : `Free, with a paid edition (${cn.replace(/^paid: /, '')})`}</td><td>${l}</td><td>${g}</td></tr>`)
      .join('')}</tbody>
  </table>`
/** Managed by a cloud: obviously paid, so no cost or license columns. */
const managedTable = (items: Row[]) => `
  <table class="simple projects">
    <thead><tr><th>Project</th><th>What it is</th><th>Good to know</th></tr></thead>
    <tbody>${items.map(([n, w, , , , g]) => `<tr><td>${n}</td><td>${w}</td><td>${g}</td></tr>`).join('')}</tbody>
  </table>`

export const ingressControllers: Lesson = {
  id: 'ingress-controllers',
  title: 'Ingress controllers',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Add-ons</span>
      <h1><span class="grad-text">Ingress</span> controllers</h1>
      <p class="lead">An Ingress is only rules; a controller follows them (see <a href="#/ingress">Ingress</a>). There
      are two families: ones you install and run in your cluster, and ones your cloud runs for you.</p>

      <h2 id="ic-oss"><span class="step">1</span>Installable: you run it in your cluster</h2>
      <p>A reverse proxy running as Pods, behind one LoadBalancer Service. Works on any cluster, any cloud. Several
      also sell a paid edition with extra features and support.</p>
      ${table([
        [link('https://docs.nginx.com/nginx-ingress-controller/', 'NGINX Ingress Controller'), 'F5\'s NGINX-based controller', 'both', 'paid: NGINX Plus', 'Apache 2.0', 'Not the same project as the retired community <em>ingress-nginx</em>.'],
        [link('https://doc.traefik.io/traefik/providers/kubernetes-ingress/', 'Traefik'), 'A modern proxy that configures itself from Ingress objects', 'both', 'paid: Traefik Hub', 'MIT', 'Also implements Gateway API.'],
        [link('https://www.haproxy.com/documentation/kubernetes-ingress/', 'HAProxy Ingress'), 'Built on the HAProxy load balancer', 'both', 'paid: HAProxy Enterprise', 'Apache 2.0', 'Known for raw performance.'],
        [link('https://developer.konghq.com/kubernetes-ingress-controller/', 'Kong Ingress Controller'), 'Kong\'s API gateway as an Ingress controller', 'both', 'paid: Kong Enterprise', 'Apache 2.0', 'Plugins for auth, rate limiting and more.'],
        [link('https://projectcontour.io/', 'Contour'), 'A CNCF project built on the Envoy proxy', 'free', '', 'Apache 2.0', 'Also implements Gateway API.'],
      ])}

      <h2 id="ic-managed"><span class="step">2</span>Managed by your cloud</h2>
      <p>No proxy Pods to run: your cloud's own load balancer follows your Ingress rules. Some still have a small
      controller you install, but the traffic goes through the cloud's service. Locked to that cloud.</p>
      ${managedTable([
        [link('https://learn.microsoft.com/en-us/azure/application-gateway/ingress-controller-overview', 'Application Gateway Ingress Controller'), 'Configures an Azure Application Gateway from your Ingresses', 'paid', 'Azure Application Gateway', 'Controller: MIT', 'Azure only.'],
        [link('https://kubernetes-sigs.github.io/aws-load-balancer-controller/', 'AWS Load Balancer Controller'), 'Creates AWS Application Load Balancers from your Ingresses', 'paid', 'AWS load balancers', 'Controller: Apache 2.0', 'A load balancer per Ingress, unless you group them.'],
        [link('https://cloud.google.com/kubernetes-engine/docs/concepts/ingress', 'GKE Ingress'), 'Built into GKE: Google Cloud load balancers from your Ingresses', 'paid', 'Google Cloud load balancers', 'Part of GKE', 'Nothing to install.'],
      ])}

      <div class="callout warn">
        <span class="callout-title">ingress-nginx is retired</span>
        The community <strong>ingress-nginx</strong> project, once the most common controller, stopped receiving fixes in
        March 2026. If you run it, plan a move: to another controller above, or to <a href="#/gateway-impls">Gateway
        API</a>, which is where the Kubernetes community is heading.
      </div>
      <p>Next: Gateway API implementations.</p>
    `
  },
}

export const gatewayImpls: Lesson = {
  id: 'gateway-impls',
  title: 'Gateway API implementations',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Add-ons</span>
      <h1>Gateway API <span class="grad-text">implementations</span></h1>
      <p class="lead">Gateway API is the standard; an implementation makes it work (see <a href="#/gateway">Gateway
      API</a>). The same two families as Ingress: run it yourself, or let your cloud do it.</p>

      <h2 id="gi-oss"><span class="step">1</span>Installable: you run it in your cluster</h2>
      <p>Proxy Pods behind a LoadBalancer Service. Many create those Pods and that Service per Gateway.</p>
      ${table([
        [link('https://gateway.envoyproxy.io/', 'Envoy Gateway'), 'The Envoy project\'s own Gateway API implementation', 'free', '', 'Apache 2.0', 'A focused, standard choice.'],
        [link('https://istio.io/latest/docs/tasks/traffic-management/ingress/gateway-api/', 'Istio'), 'A service mesh that also handles traffic coming in', 'free', '', 'Apache 2.0', 'Worth it if you want a mesh too. AKS offers it as an add-on.'],
        [link('https://docs.cilium.io/en/stable/network/servicemesh/gateway-api/gateway-api/', 'Cilium'), 'A network plugin with Gateway API built in', 'both', 'paid: Isovalent Enterprise', 'Apache 2.0', 'One less component if Cilium is already your network plugin.'],
        [link('https://docs.nginx.com/nginx-gateway-fabric/', 'NGINX Gateway Fabric'), 'F5\'s NGINX-based implementation', 'both', 'paid: NGINX Plus', 'Apache 2.0', 'The NGINX path forward after ingress-nginx.'],
        [link('https://doc.traefik.io/traefik/providers/kubernetes-gateway/', 'Traefik'), 'The same proxy as the Ingress controller', 'both', 'paid: Traefik Hub', 'MIT', 'Handy if you run Ingress and Gateway side by side.'],
        [link('https://kgateway.dev/', 'kgateway'), 'A CNCF project built on Envoy, formerly Gloo', 'free', '', 'Apache 2.0', 'Also aimed at AI and API gateway use.'],
      ])}

      <h2 id="gi-managed"><span class="step">2</span>Managed by your cloud</h2>
      <p>No proxy Pods in your cluster: the cloud's load balancer is configured from your Gateways and routes (see
      <a href="#/gateway">why that needs no Pods</a>).</p>
      ${managedTable([
        [link('https://cloud.google.com/kubernetes-engine/docs/concepts/gateway-api', 'GKE Gateway controller'), 'Google Cloud load balancers from your Gateways', 'paid', 'Google Cloud load balancers', 'Part of GKE', 'Pick it with a GKE GatewayClass.'],
        [link('https://learn.microsoft.com/en-us/azure/application-gateway/for-containers/overview', 'Application Gateway for Containers'), 'Azure\'s managed load balancer for Gateway API', 'paid', 'an Azure service', 'Azure service', 'Azure only.'],
        [link('https://www.gateway-api-controller.eks.aws.dev/', 'AWS Gateway API Controller'), 'Maps Gateways and routes to Amazon VPC Lattice', 'paid', 'Amazon VPC Lattice', 'Controller: Apache 2.0', 'Aimed at service-to-service traffic across clusters.'],
      ])}
      <p>The full, up-to-date list, with how much of the standard each one supports, is on the
      ${link('https://gateway-api.sigs.k8s.io/implementations/', 'Gateway API implementations page')}.</p>
      <p>Next: sidecar add-ons, like Dapr and service meshes.</p>
    `
  },
}

export const sidecarAddons: Lesson = {
  id: 'sidecar-addons',
  title: 'Sidecar add-ons',
  render(root) {
    root.innerHTML = `
      <span class="eyebrow">Advanced topics · Add-ons</span>
      <h1><span class="grad-text">Sidecar</span> add-ons</h1>
      <p class="lead">Some add-ons give your app new abilities without you changing a line of it: secure connections,
      secrets as files, tracing, ready-made building blocks. They do it by adding a <strong>sidecar</strong> container
      next to your app, automatically.</p>

      <h2 id="sa-how"><span class="step">1</span>How the sidecar gets there</h2>
      <p>You mark a namespace or a Pod with a label or an annotation. When the Pod is created, the add-on's
      <a href="#/webhooks">mutating webhook</a> adds its container to the Pod, before it's even saved. Your YAML has one
      container; the running Pod has two (see <a href="#/pod#pod-sidecar">two containers, side by side</a>).</p>
      <section class="lab" id="lab-inject">
        <div class="lab-head"><span class="badge">WATCH</span><strong>A sidecar, injected</strong>
          <span class="chip" style="margin-left:auto" data-k="status"></span>
        </div>
        <div class="lab-body">
          <svg class="viz" viewBox="0 0 660 200" role="img" aria-label="A Deployment with one container and a dapr annotation is applied. The add-on's mutating webhook adds a daprd sidecar, so the running Pod has two containers, 2/2 ready."></svg>
          <p class="viz-caption" data-k="caption" aria-live="polite"></p>
        </div>
      </section>
      <p>Here with Dapr: two annotations on an otherwise ordinary Deployment.</p>
      <pre>apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders
spec:
  replicas: 2
  selector:
    matchLabels:
      app: orders
  template:
    metadata:
      labels:
        app: orders
      <span class="hl">annotations:
        dapr.io/enabled: "true"</span>       <span class="cm"># "inject a Dapr sidecar"</span>
        <span class="hl">dapr.io/app-id: "orders"</span>      <span class="cm"># its name for other apps</span>
    spec:
      containers:
        - name: orders
          image: ghcr.io/example/orders:1.0</pre>
      <p>Then <code>kubectl get pods</code> shows <code>2/2</code> ready: your container, and the sidecar. To read the
      sidecar's logs, name it: <code>kubectl logs orders-… -c daprd</code>.</p>

      <h2 id="sa-list"><span class="step">2</span>The well-known ones</h2>
      <table class="simple projects">
        <thead><tr><th>Project</th><th>What its sidecar does</th><th>Turned on with</th><th>Cost</th><th>License</th></tr></thead>
        <tbody>
          <tr><td>${link('https://dapr.io/', 'Dapr')}</td><td>Ready-made building blocks on <code>localhost</code>: state
          storage, publish/subscribe messaging, calling other services, secrets.</td><td><code>dapr.io/enabled</code>
          annotation</td><td>Free</td><td>Apache 2.0</td></tr>
          <tr><td>${link('https://istio.io/latest/docs/setup/additional-setup/sidecar-injection/', 'Istio')}</td><td>An Envoy proxy in
          front of the app: encrypted connections between services, retries, traffic splitting, metrics.</td><td><code>istio-injection=enabled</code>
          label on the namespace</td><td>Free</td><td>Apache 2.0</td></tr>
          <tr><td>${link('https://linkerd.io/2/features/proxy-injection/', 'Linkerd')}</td><td>A small, fast proxy with the same
          kind of job: encryption, retries, metrics.</td><td><code>linkerd.io/inject: enabled</code> annotation</td><td>Free, with a
          paid edition (stable releases come from vendors like Buoyant)</td><td>Apache 2.0</td></tr>
          <tr><td>${link('https://developer.hashicorp.com/vault/docs/platform/k8s/injector', 'Vault Agent Injector')}</td><td>Fetches
          secrets from HashiCorp Vault and writes them as files in the Pod, kept up to date.</td><td><code>vault.hashicorp.com/agent-inject</code>
          annotation</td><td>Free, with a paid edition (Vault Enterprise)</td><td>MPL 2.0</td></tr>
          <tr><td>${link('https://opentelemetry.io/docs/platforms/kubernetes/operator/automatic/', 'OpenTelemetry Operator')}</td><td>A
          collector that gathers the app's traces and metrics and sends them on.</td><td><code>sidecar.opentelemetry.io/inject</code>
          annotation</td><td>Free</td><td>Apache 2.0</td></tr>
        </tbody>
      </table>

      <h2 id="sa-less"><span class="step">3</span>Sidecarless: the same job, one level down</h2>
      <p>A sidecar in every Pod adds up: extra memory and CPU in each one, and updating the sidecar means restarting your
      apps. So meshes are moving the proxy out of the Pod:</p>
      <ul>
        <li><strong>Istio ambient mode</strong> runs one small proxy per <em>node</em> for encryption, plus optional shared
        proxies for advanced traffic rules. No sidecars.</li>
        <li><strong>Cilium</strong> does much of it inside the node's kernel, with eBPF, as part of the network plugin.</li>
      </ul>
      <p>That's why Istio isn't quite "a sidecar add-on" anymore: it can be either. See
      ${link('https://istio.io/latest/docs/ambient/overview/', 'Istio ambient mode')}.</p>
      <p>Next: cert-manager.</p>
    `
    return injectAnim($(root, '#lab-inject'))
  },
}

function injectAnim(lab: HTMLElement): () => void {
  const svg = $<SVGSVGElement>(lab, 'svg')
  svg.innerHTML = `
    <g class="box you"><rect x="10" y="40" width="170" height="110" rx="12" /></g>
    <text x="24" y="64" class="svg-sub">your YAML</text>
    <text x="24" y="88" class="svg-tiny">dapr.io/enabled: "true"</text>
    <g class="ctr tint-deploy"><rect x="24" y="102" width="140" height="30" rx="7" /></g>
    <text x="94" y="122" text-anchor="middle" class="svg-tiny bar-text">orders</text>
    <path class="wire" d="M180 95 L240 95" />
    <g class="box cp" data-k="wh"><rect x="240" y="55" width="160" height="80" rx="12" /></g>
    <text x="320" y="84" text-anchor="middle" class="svg-sub">mutating</text>
    <text x="320" y="104" text-anchor="middle" class="svg-sub">webhook</text>
    <text x="320" y="122" text-anchor="middle" class="svg-tiny">Dapr's injector</text>
    <path class="wire" d="M400 95 L460 95" />
    <g class="box pod"><rect x="460" y="20" width="190" height="150" rx="14" /></g>
    <text x="476" y="44" class="svg-sub">Pod</text>
    <text x="634" y="44" text-anchor="end" class="label" data-k="ready"></text>
    <g class="entry" data-k="app"><g class="ctr tint-deploy"><rect x="476" y="62" width="158" height="34" rx="7" /></g>
      <text x="555" y="84" text-anchor="middle" class="svg-tiny bar-text">orders (your app)</text></g>
    <g class="entry" data-k="side"><g class="ctr tint-ds"><rect x="476" y="110" width="158" height="34" rx="7" /></g>
      <text x="555" y="132" text-anchor="middle" class="svg-tiny bar-text">daprd (sidecar)</text></g>`
  const q = (s: string) => svg.querySelector(s)!
  const show = (k: string, on: boolean) => q(`[data-k=${k}]`).classList.toggle('show', on)
  return autoplay(lab, async (pause) => {
    show('app', false)
    show('side', false)
    q('[data-k=wh]').classList.remove('on')
    q('[data-k=ready]').textContent = ''
    status(lab, 'one container', 'amber')
    caption(lab, 'Your Deployment has one container, plus an annotation.')
    if (!(await pause(2200))) return
    q('[data-k=wh]').classList.add('on')
    caption(lab, 'As the Pod is created, Dapr\'s mutating webhook sees the annotation…')
    if (!(await pause(1800))) return
    show('app', true)
    show('side', true)
    q('[data-k=ready]').textContent = '2/2'
    status(lab, 'two containers', 'teal')
    caption(lab, '…and adds its sidecar. The running Pod has your app and daprd, side by side.')
    await pause(3400)
  })
}
