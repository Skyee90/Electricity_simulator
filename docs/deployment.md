# Deploy the simulator

The React interface and FastAPI service share one origin in the production build. Use the root Dockerfile to build the frontend and package it with the Python server. SQLite stores simulation state on the server's filesystem. A JSON export preserves a world independently of the service.

## Test the container locally

From the repository root, with Docker running, build the image and start a container. Setting the port explicitly makes the URL predictable across machines.

```sh
docker build -t virtual-city .
docker run --name virtual-city-demo -e PORT=8000 -e CITY_DB=/data/gridgrove.sqlite3 -v gridgrove-worlds:/data -p 127.0.0.1:8000:8000 virtual-city
```

Open [the local simulator](http://localhost:8000). Inspect a house, toggle an appliance and advance an hour. Refresh the page in the same browser and check that the clock and the selected house's energy readings survived. The named volume `gridgrove-worlds` holds the SQLite file. Attaching it at the same path to a replacement container restores the database. The visitor's `gridgrove` cookie identifies their row. Export a world to transfer it to another browser.

## Run a free classroom demonstration on Render

1. Put the complete project, including the Dockerfile, in a Git repository you can deploy. Leave saved worlds, real personal data and local SQLite files out of the repository.
2. Create a **Web Service**, connect the repository and select its branch. Set the root directory to the folder containing the Dockerfile. Choose **Docker** as the language and **Free** as the compute plan. Leave the Docker command empty to use the image's startup command. [Render Docker setup](https://render.com/docs/docker)
3. Set the `PORT` environment variable to `8000` so the container and service agree on the listening port. Deploy the service and open the assigned HTTPS URL once the build succeeds. [Render web service configuration](https://render.com/docs/web-services)
4. Repeat the local smoke test using the public URL. Export a world before your class and rehearse importing it after a fresh start. Keep a local copy of the app for presentations where the network is unavailable.

Free web services may spin down after 15 idle minutes. The next request starts the service and can take about a minute. Restarts, redeployments and spin-downs can discard SQLite data. Free instances have shared monthly usage limits and lack persistent disks. Review current quotas and choose a suitable data store before promising durable hosted workspaces. [Render free service limits](https://render.com/docs/free)
