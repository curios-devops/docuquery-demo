Build your first RAG using Python / ChromaDB / OpenAI
QnA for the MET museum’s Egyptian art department
Nermeen Abdel-Aziz
Nermeen Abdel-Aziz

Follow
7 min read
·
Mar 18, 2024
17




Introduction
What started as searching the web to find Impressionists’ paintings in different museum around the globe, turned out to be a post about building RAG using ChromaDB in Python. So let me skip the intro and cut it to the chase …

If you are exploring what are the options and being introduced to using RAG, then this post is for YOU.

This post is a tutorial to build a QnA for the MET museum’s Egyptian art department, by creating a RAG implementation using Python, ChromaDB and OpenAI.

It is, however, written in steps. If you are more concerned with the RAG / Open perspective skip to step 3. Step 1 and 2 will be for knowledge sources for Ancient Egyptian History online.

What is RAG ?
What is also called Grounding the LLM, is an approach to combine both Retrieval Models and Generative Models, in order to provide the end user with data that has been retrieved from the populated data (in this case ChromaDB) and a human-like response that is provided from the LLM (in this case OpenAI).
Two of the main use cases for this approach, is to bring LLM to the present having up to date data, as LLMs have been trained for past data as of a specific time. Another, is having domain specific and/or private data included in the results in a correct way, and that is to reduce hallucinations in LLMs and pertain privacy. Also, an added value is cost efficiency of this approach.

Press enter or click to view image in full size

The Temple of Dendur. Copyright of the MET. https://www.metmuseum.org/art/collection/search/547802
So here is the plan, we will start with building a Museum robot that answers QnA for artefacts and info around it. That Musuem happens to be the MET and that is for the Egyptian Art departement in the MET specifically. Many good reasons for that, but mainly that the MET API is pretty awesome, and can be found here. We will also (optionally) include information from the DEU project by UCL, which can be found here.

Highlevel Tech Prereqs:
- Chroma DB / OpenAI / Python /Azure Language Services (Optional — free edition)

Now let’s start with having a step by step approach for this post/tutorial. You can also find the entire code on GitHub here.

Step 1: Load the Data
Step 2: Include Other sources (Optional)
Step 3: Build a RAG architecture using ChromaDB
Step 4: Query the Data using LangChain / OpenAI
Ok, let’s go.

Step 1, Load the Data:
The MET API provided a number of options for API calls to be able to access the knowledge base. Since the aim is to query for Ancient Egyptian History and Artefacts. The focus will be on Department 10, which houses Egyptian Art. We, then, use the GET API call to retrieve the list of objects:
https://collectionapi.metmuseum.org/public/collection/v1/search?departmentId=10&q=egypt

We parse the output to json and order it, in case of a pause for the code

object_id_strings = response1.text.split(",")
objectIDs = json.loads(response1.text)['objectIDs']
objectIDs.sort()
Now, we iterate over each object and fetch the details, by requesting GET requests for each Object using this URL:
https://collectionapi.metmuseum.org/public/collection/v1/objects/<ObjectID>

The objects are grouped by partitions in the code. That is to group the images in folders as partitions for faster retrieval. And, more importantly to add the data to ChromaDB, while maintaining two delimiters:
- Avoiding high volume of calls to the OpenAI embedding function ‘text-embedding-ada-002’
- Avoiding grouping the objects into chunks that will bypass the acceptable range by OpenAI API calls.
More on the token usage, here.

Objects are loaded to a dataframe. And the dataframe is then combined to a document. The aim for this is to increase the efficiency of the LLM by accessing textual data rather than tabular.

 #create the dataframe with the index as the objectID 
 d_artwork = pd.DataFrame(columns = artwork_keys, index=[0])
 d_artwork.set_index('objectID')
 d_artwork.set_index('part_index')
And, the images, when applicable, are stored in a file system. This can also be a Datalake with the same partitioning index and strategy in the code.

Get Nermeen Abdel-Aziz’s stories in your inbox
Join Medium for free to get updates from this writer.

Enter your email
Subscribe
The data is then loaded to ChromaDB, which will be mentioned in detail in Step 3.

Step 2, Include Other Sources:
The second source of data is the UCL DEU project. The aim of loading the data is to provide contextual information about each of the topics mentioned in the user’s query, rather than only responding with a list of artefacts.
This task, however, is handled by parsing the HTML page for the DEU project’s appendix page using BeautifulSoup, which can be found here:
https://www.ucl.ac.uk/museums-static/digitalegypt/alphabet.html

#parse the output of the GET/HTML using beautiful soup 
soup = BeautifulSoup(response.text, 'html.parser')
Once the data is loaded, it is parsed. And, the links are iterated over to download the details of each term as mentioned in the appendix. Then, the data is added to the collection in ChromaDB with the same approach mentioned earlier of ID — Document — Metadata.

Step 3, Build a RAG architecture using ChromaDB:
The entire aim of creating the ChromaDB collections is to build a RAG scenario by using the data that was loaded from in Step 1 and 2.

We will, then, register to OpenAI to use the API. There is a free trial that you can leverage for using the API. We will, also, install ChromaDB and initiate the chroma client. While this has a number of ways, we will use the persisted approach.

pip install chromadb

import chromadb
chroma_client = chromadb.PersistentClient(path=<file_path_where_chromadb_is_stored>)
chroma_client.heartbeat()
Once ChromaDB has been installed, we will create the collection and apply OpenAI’s ‘text-embedding-ada-002’ to apply the embeddings. This will be used for vectorisation, rather than the default algorithm used by ChromaDB. However, as mentioned earlier be conscious of the usage patterns / governance for OpenAI models.

from chromadb.utils import embedding_functions
openai_ef = embedding_functions.OpenAIEmbeddingFunction(
                model_name="text-embedding-ada-002", 
                api_key = OPENAI_API_KEY)

collection = client.get_or_create_collection(name=deptName, embedding_function=openai_ef)
We will create two collections:
- one for the MET API dataset
- another for the UCL’s.

The main components then to be included to the collection are:
- the IDs, the embeddings, the metadata, the URIs and the data.

For this tutorial, we are mainly using the IDs, metadata and documents. IDs and partitions mentioned in Step 1 & 2 are included in the metadatas as well for better retrieval when using the agents to retrieve the IDs and partitioning index as mentioned in Step 4.

Documents are constructed from the tabular data as mentioned in Step 1. A try-except block is included for 20 seconds and 7 minutes and 12 seconds to overcome the throttling of OpenAI’s model, whether per minute, per day or other.

collection.add(
    documents = d_artwork_documents['objectDesc'].tolist(),
    metadatas = list_of_dictionaries,
    ids = d_artwork_documents['objectID'].tolist()
)     
Step 4, Query the Data using LangChain / OpenAI:
When querying the created collections, we will use LangChain and OpenAI to provide a more interactive experience for the end user. Specifically, we will be using QAChain Retriever.
We will define a number of items for the Retriever,
- the LLM which is OpenAI
- the db which is the collection for the source of question
- an explanation / description of what are the metadata fields and what type of info is available in the documents

#specify the collection of question 
db = Chroma(
    client=client,
    collection_name=deptName,
    embedding_function=embeddings
)
#info about the document and metadata fields to be used by the retreiver 
metadata_field_info = [
    AttributeInfo(
        name="part_index",
        description="The partition for where the image is stored",
        type="string",
    )
]
document_content_description = "Brief summary of an artifact at the MET in the Egyptian Art Department"

#init the llm and retreiver 
llm = OpenAI(temperature=0, openai_api_key = OPENAI_API_KEY)
Once the retriever has been created, we have a number of approaches to query the dataset. In this tutorial, we are querying once using the get_relevant_document and once using the chain_type = “refine” option.

question = "What are the artworks related to Amun-Re?"

result_direct_retreival = retriever.get_relevant_documents(question)

qa_chain_re = RetrievalQA.from_chain_type(
    llm,
    retriever=db_deu.as_retriever(),
    chain_type="refine")
result_refine_deu = qa_chain_re.invoke({"query": question})
We then parse the results of the get_relevant_documents to fetch the IDs and partitioning indices to print the images. Also, the refine option, will involve 4 calls to the LLM, which will provide a verbose answer in most cases.

Another step is included to provide context information about the topics of question. Rather than just including the artefacts. The approach, for this, is to identify the entities in the question using Named Entity Recognition. Once the entities have been identified, we will start another call using the QAChain retriever to the LCU collection.

#iterate over each entitiy using the UCL collection 
for entity in entities: 
    construct_query = ""
    if(entity['text']!=None):
        construct_query = construct_query + "Provide me info about "+entity['text']
        entities_string.append(entity['text'])
    qa_chain_re = RetrievalQA.from_chain_type(
      llm,
      retriever=db_deu.as_retriever(),
      chain_type="refine"
    )
    result_refine_deu = qa_chain_re.invoke({"query": construct_query})
