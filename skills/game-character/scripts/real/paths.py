# Where the downloaded library lives (RB) and where results go (OUT). Change them with environment variables.
import os
RB=os.path.join(os.path.abspath(os.environ.get('ROCKETBOX','rocketbox')),'')
OUT=os.path.join(os.path.abspath(os.environ.get('OUT','out')),''); os.makedirs(OUT,exist_ok=True)
